import {DB_NAME, DB_VERSION} from '../../src/services/storage/db';

const PROJECT_ID = 'cypress-project-1';
const ANTHROPIC_STREAM = 'http://localhost:3001/api/anthropic/stream';

const anthropicReply = (text: string) => ({
  statusCode: 200,
  headers: {'content-type': 'text/event-stream'},
  body: [
    `data: ${JSON.stringify({type: 'content_block_delta', delta: {type: 'text_delta', text}})}`,
    'data: [DONE]',
    ''
  ].join('\n\n')
});

function seed(win: Window): Promise<void> {
  const now = Date.now();
  return new Promise((resolve, reject) => {
    const request = win.indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(['entityCategories', 'entities', 'lore_documents', 'lore_fact_proposals'], 'readwrite');
      tx.objectStore('entityCategories').put({
        id: 'characters', projectId: PROJECT_ID, kind: 'character', name: 'Characters',
        slug: 'characters', fieldSchema: [], createdAt: now
      });
      tx.objectStore('entities').put({
        id: 'entity-sera', projectId: PROJECT_ID, categoryId: 'characters', name: 'Sera',
        fields: {}, links: [], createdAt: now, updatedAt: now
      });
      tx.objectStore('lore_documents').put({
        id: 'note-rumors', projectId: PROJECT_ID, title: 'Harbor rumors', kind: 'general_lore', format: 'plain_text',
        content: 'They say Sera was a spy all along.', source: {type: 'manual'}, status: 'active',
        createdAt: now, updatedAt: now
      });
      tx.objectStore('lore_fact_proposals').put({
        id: 'proposal-spy', projectId: PROJECT_ID, loreDocumentId: 'note-rumors', targetType: 'entity',
        targetId: 'entity-sera', targetName: 'Sera', factType: 'background', value: 'secretly a spy',
        confidence: 0.8, evidence: {start: 9, end: 33, text: 'Sera was a spy all along'},
        status: 'proposed', createdAt: now, updatedAt: now
      });
      tx.oncomplete = () => {db.close(); resolve();};
      tx.onerror = () => {db.close(); reject(tx.error);};
      tx.onabort = () => {db.close(); reject(tx.error);};
    };
  });
}

// Same arithmetic as the RAG service's deterministic dev/Cypress embedding fallback.
const fallbackEmbedding = (text: string): number[] => {
  const buckets = new Array<number>(32).fill(0);
  const normalized = text.toLowerCase();
  for (let i = 0; i < normalized.length; i += 1) buckets[i % 32] += (normalized.charCodeAt(i) % 31) / 31;
  return buckets;
};

/** Adds Brannic, and an accepted service fact as the RAG index holds it after a context rebuild. */
function seedBrannicServiceFact(win: Window): Promise<void> {
  const now = Date.now();
  const writeEntity = new Promise<void>((resolve, reject) => {
    const request = win.indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(['entities'], 'readwrite');
      tx.objectStore('entities').put({
        id: 'entity-brannic', projectId: PROJECT_ID, categoryId: 'characters', name: 'Brannic',
        fields: {}, links: [], createdAt: now, updatedAt: now
      });
      tx.oncomplete = () => {db.close(); resolve();};
      tx.onerror = () => {db.close(); reject(tx.error);};
    };
  });
  const writeChunk = new Promise<void>((resolve, reject) => {
    const request = win.indexedDB.open(`rag-${PROJECT_ID}`, 2);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore('chunks', {keyPath: 'id'});
      store.createIndex('by-document', 'documentId');
      store.createIndex('by-type', 'metadata.type');
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const content = 'Brannic background: Compact service: twenty years';
      const tx = db.transaction(['chunks'], 'readwrite');
      tx.objectStore('chunks').put({
        id: 'canon-fact:brannic-service-0', documentId: 'canon-fact:brannic-service', documentTitle: 'Brannic',
        content, embedding: fallbackEmbedding(content),
        metadata: {type: 'canon_fact', entityIds: ['entity-brannic'], tags: ['canon_fact', 'background']}
      });
      tx.oncomplete = () => {db.close(); resolve();};
      tx.onerror = () => {db.close(); reject(tx.error);};
    };
  });
  return Promise.all([writeEntity, writeChunk]).then(() => undefined);
}

const ask = (question: string) => {
  cy.get('textarea[placeholder^="Ask about your characters"]').should('not.be.disabled').type(question);
  cy.contains('button', /^Send$/).click();
};

/**
 * Holds or fails reads of the pending-proposal store inside the app window,
 * so the test can act while proposals are still loading or after a failed load.
 */
function patchProposalReads(win: Window, mode: 'hold' | 'fail') {
  // Project reads go through the store's projectId index (3.23b), so patch
  // both getAll methods and match the proposal store by name.
  const globals = win as unknown as {IDBObjectStore: typeof IDBObjectStore; IDBIndex: typeof IDBIndex};
  const targets = [
    {proto: globals.IDBObjectStore.prototype, storeName: (self: IDBObjectStore) => self.name},
    {proto: globals.IDBIndex.prototype, storeName: (self: IDBIndex) => self.objectStore.name}
  ] as const;
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const originals = targets.map(({proto, storeName}) => {
    const original = proto.getAll;
    proto.getAll = function patchedGetAll(this: never, ...args: never[]) {
      if (storeName(this) !== 'lore_fact_proposals') return (original as (...a: never[]) => IDBRequest).apply(this, args);
      if (mode === 'fail') throw new DOMException('Simulated read failure', 'UnknownError');
      const request = (original as (...a: never[]) => IDBRequest).apply(this, args);
      Object.defineProperty(request, 'onsuccess', {
        configurable: true,
        set(handler: (event: Event) => void) {
          request.addEventListener('success', (event) => {
            void gate.then(() => handler.call(request, event));
          });
        }
      });
      return request;
    } as typeof proto.getAll;
    return {proto, original};
  });
  return {
    release: () => release(),
    restore: () => {
      originals.forEach(({proto, original}) => {
        (proto as {getAll: unknown}).getAll = original;
      });
      release();
    }
  };
}

describe('Ask your project', () => {
  beforeEach(() => {
    cy.viewport(1400, 1000);
    cy.visit('/');
    cy.seedSmokeProjectData();
    cy.window().then((win) => seed(win));
    cy.window().then((win) => win.localStorage.setItem('anthropic_api_key', 'cypress-test-key'));
    cy.reload();
    cy.contains('strong', 'Cypress Smoke Project').should('be.visible');
  });

  it('is reachable from More, answers factual questions without guessing, and lists pending proposals only when asked', () => {
    let requests = 0;
    cy.intercept('POST', ANTHROPIC_STREAM, (request) => {
      requests += 1;
      request.reply(anthropicReply('unexpected'));
    });
    cy.contains('button', 'More').click();
    cy.contains('a', 'Ask your project').click();
    cy.location('pathname').should('eq', '/ask');
    cy.contains('h1', 'Ask your project').should('be.visible');
    cy.contains('button', 'Ask the writing coach').should('not.exist');

    ask('Is Sera a spy?');
    cy.contains("won't guess").should('be.visible');
    cy.contains('Pending, not accepted canon').should('not.exist');

    cy.contains('label', 'Include pending proposals').find('input').check();
    cy.contains('1 pending proposal from Source Notes').should('be.visible');
    ask('Was Sera ever a spy?');
    cy.contains('Pending, not accepted canon (from Source Note review):').should('be.visible');
    cy.contains('li', 'Sera — background: secretly a spy').should('be.visible');
    cy.then(() => expect(requests, 'factual questions never reach the model').to.equal(0));

    // A separate conversation from the Workspace drawer.
    cy.window().then((win) => {
      expect(win.sessionStorage.getItem(`wbd:assistant-conversation:ask:${PROJECT_ID}`)).to.contain('Was Sera ever a spy?');
      expect(win.sessionStorage.getItem(`wbd:assistant-conversation:${PROJECT_ID}`) ?? '').not.to.contain('Was Sera ever a spy?');
    });
  });

  it('labels pending proposals for discussion, and keeps them out unless asked', () => {
    cy.intercept('POST', ANTHROPIC_STREAM, anthropicReply('If the rumor holds, her loyalty becomes the open question.')).as('discussion');
    cy.visit('/ask');
    ask('Help me think through the spy rumor about Sera.');
    cy.wait('@discussion').then(({request}) => {
      expect(JSON.stringify(request.body)).not.to.contain('secretly a spy');
    });

    cy.contains('label', 'Include pending proposals').find('input').check();
    cy.contains('1 pending proposal from Source Notes').should('be.visible');
    ask('Help me think through the spy rumor about Sera.');
    cy.wait('@discussion').then(({request}) => {
      const body = JSON.stringify(request.body);
      expect(body).to.contain('Pending proposal, not canon - Sera — background: secretly a spy');
      expect(body).to.contain('never as established fact');
    });
    // Both replies have the same text; the latest is the one in view.
    cy.get('[class*="messageContent"]').last().should('be.visible').and('contain.text', 'her loyalty becomes the open question');
  });

  it('holds Send until pending proposals have loaded after the option is checked', () => {
    cy.intercept('POST', ANTHROPIC_STREAM, anthropicReply('Then her loyalty is the open question.')).as('discussion');
    cy.visit('/ask');
    cy.get('textarea[placeholder^="Ask about your characters"]').should('not.be.disabled');
    cy.window().then((win) => {
      const reads = patchProposalReads(win, 'hold');
      cy.contains('label', 'Include pending proposals').find('input').check();
      cy.contains('Loading pending proposals…').should('be.visible');
      cy.get('textarea[placeholder^="Ask about your characters"]').type('Help me think through the spy rumor about Sera.');
      cy.contains('button', /^Send$/).should('be.disabled');
      cy.get('textarea[placeholder^="Ask about your characters"]').type('{enter}');
      cy.get('textarea[placeholder^="Ask about your characters"]').should('contain.value', 'spy rumor');
      cy.then(() => reads.restore());
    });
    cy.contains('1 pending proposal from Source Notes').should('be.visible');
    cy.contains('button', /^Send$/).should('be.enabled').click();
    cy.wait('@discussion').then(({request}) => {
      expect(JSON.stringify(request.body)).to.contain('Pending proposal, not canon - Sera — background: secretly a spy');
    });
  });

  it('shows a failed proposal load with Retry instead of reporting none, and can be turned off', () => {
    cy.visit('/ask');
    cy.get('textarea[placeholder^="Ask about your characters"]').should('not.be.disabled');
    cy.window().then((win) => {
      const reads = patchProposalReads(win, 'fail');
      cy.contains('label', 'Include pending proposals').find('input').check();
      cy.contains('[role="alert"]', 'Pending proposals could not be loaded, so none are included.').should('be.visible');
      cy.contains('0 pending proposals').should('not.exist');
      cy.get('textarea[placeholder^="Ask about your characters"]').type('Help me think through the rumor.');
      cy.contains('button', /^Send$/).should('be.disabled');
      cy.then(() => reads.restore());
    });

    cy.contains('label', 'Include pending proposals').find('input').uncheck();
    cy.contains('[role="alert"]', 'Pending proposals could not be loaded').should('not.exist');
    cy.contains('Off: only accepted canon').should('be.visible');
    cy.contains('button', /^Send$/).should('be.enabled');

    cy.window().then((win) => {
      const reads = patchProposalReads(win, 'fail');
      cy.contains('label', 'Include pending proposals').find('input').check();
      cy.contains('button', 'Retry').should('be.visible');
      cy.then(() => reads.restore());
    });
    cy.contains('button', 'Retry').click();
    cy.contains('1 pending proposal from Source Notes').should('be.visible');
    cy.contains('[role="alert"]', 'Pending proposals could not be loaded').should('not.exist');
  });

  it('resolves a two-turn fact check from the previous question, without the model (1.4b)', () => {
    let requests = 0;
    cy.intercept('POST', ANTHROPIC_STREAM, (request) => {
      requests += 1;
      request.reply(anthropicReply('unexpected'));
    });
    cy.window().then((win) => seedBrannicServiceFact(win));
    cy.visit('/ask');
    ask('Who is Brannic?');
    cy.contains("won't").should('be.visible');
    ask('How long has he served?');
    cy.contains(
      'Answering about Brannic, from your previous question. Brannic has served the Compact for twenty years.'
    ).should('be.visible');
    cy.then(() => expect(requests, 'the follow-up never reaches the model').to.equal(0));
  });

  it('asks which record a follow-up means when the previous turn named several (1.4b)', () => {
    let requests = 0;
    cy.intercept('POST', ANTHROPIC_STREAM, (request) => {
      requests += 1;
      request.reply(anthropicReply('unexpected'));
    });
    cy.window().then((win) => seedBrannicServiceFact(win));
    cy.visit('/ask');
    ask('Did Sera ever meet Brannic?');
    cy.contains("won't").should('be.visible');
    ask('And his rank?');
    cy.contains("This follow-up could be about Sera or Brannic, so I haven't answered it.").should('be.visible');
    cy.then(() => expect(requests, 'an ambiguous follow-up never reaches the model').to.equal(0));
  });

  it('fails closed on an instruction-phrased factual request (1.4b)', () => {
    let requests = 0;
    cy.intercept('POST', ANTHROPIC_STREAM, (request) => {
      requests += 1;
      request.reply(anthropicReply('The ledger is kept under the harbor stones.'));
    });
    cy.visit('/ask');
    ask('Remind me where the ledger is kept');
    cy.contains("won't").should('be.visible');
    cy.contains('under the harbor stones').should('not.exist');
    cy.then(() => expect(requests, 'instruction-phrased factual requests never reach the model').to.equal(0));
  });

  it('saves a reply only through the Source Note preview', () => {
    cy.intercept('POST', ANTHROPIC_STREAM, anthropicReply('A harbor smuggler could have started the rumor.'));
    cy.visit('/ask');
    ask('Brainstorm who started the rumor about Sera.');
    cy.contains('A harbor smuggler could have started the rumor.').should('be.visible');
    cy.contains('button', 'Save as Source Note').click();
    cy.contains('strong', 'Save as draft Source Note').should('be.visible');
    // The author reviews the question with the reply, and can edit it (5.17).
    cy.get('textarea[id]').filter(':visible').last()
      .should('contain.value', 'Question: Brainstorm who started the rumor about Sera.')
      .and('contain.value', 'A harbor smuggler could have started the rumor.')
      .type(' Check the dock ledgers.');
    cy.contains('button', 'Confirm action').click();
    cy.contains('as a draft Source Note').should('be.visible');
    cy.visit('/lore');
    cy.contains('Question: Brainstorm who started the rumor about Sera.').should('exist');
    cy.window().then((win) => new Cypress.Promise<string[]>((resolve, reject) => {
      const request = win.indexedDB.open(DB_NAME);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const all = request.result.transaction('lore_documents').objectStore('lore_documents').getAll();
        all.onsuccess = () => {
          request.result.close();
          resolve((all.result as Array<{content: string}>).map((note) => note.content));
        };
      };
    })).should('include',
      'Question: Brainstorm who started the rumor about Sera.\n\nAnswer:\nA harbor smuggler could have started the rumor. Check the dock ledgers.');
  });

  it('continues the conversation from the expanded reply (5.17)', () => {
    let calls = 0;
    const bodies: string[] = [];
    cy.intercept('POST', ANTHROPIC_STREAM, (request) => {
      calls += 1;
      bodies.push(JSON.stringify(request.body));
      request.reply(anthropicReply(calls === 1 ? 'Two suspects: 1) the harbor smuggler 2) the archivist' : 'The archivist had the motive.'));
    });
    cy.visit('/ask');
    ask('Brainstorm who started the rumor about Sera.');
    cy.contains('Two suspects').should('be.visible');
    cy.contains('button', 'Expand').click();
    cy.get('[role="dialog"]').within(() => {
      cy.contains('You asked: Brainstorm who started the rumor about Sera.').should('be.visible');
      cy.contains('label', 'Continue the conversation').click();
      cy.focused().type('Option 2{enter}');
      cy.contains('The archivist had the motive.').should('be.visible');
      cy.contains('You asked: Option 2').should('be.visible');
    });
    cy.then(() => {
      expect(bodies[1], 'the answer carries the offered options').to.contain('1) the harbor smuggler 2) the archivist');
      expect(bodies[1]).to.contain('Brainstorm who started the rumor about Sera.');
    });
  });
});
