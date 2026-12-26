import {DB_NAME, DB_VERSION} from '../../src/services/storage/db';

function setSeededProjectToGeneralFiction(): Cypress.Chainable<void> {
  return cy.window().then(
    (win) =>
      new Cypress.Promise<void>((resolve, reject) => {
        const openRequest = win.indexedDB.open(DB_NAME, DB_VERSION);
        openRequest.onerror = () => reject(openRequest.error);
        openRequest.onsuccess = () => {
          const db = openRequest.result;
          const tx = db.transaction(['projectSettings'], 'readwrite');
          const store = tx.objectStore('projectSettings');
          const getRequest = store.get('settings-cypress-project-1');

          getRequest.onerror = () => reject(getRequest.error);
          getRequest.onsuccess = () => {
            store.put({
              ...getRequest.result,
              projectMode: 'general',
              featureToggles: {
                enableGameSystems: false,
                enableRuntimeModifiers: false,
                enableSettlementAndZoneSystems: false,
                enableRuleAuthoring: false
              }
            });
          };
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => {
            db.close();
            reject(tx.error);
          };
          tx.onabort = () => {
            db.close();
            reject(tx.error);
          };
        };
      })
  );
}

function seedUnusedSolutionCandidate(): Cypress.Chainable<void> {
  return cy.putIndexedDbRecords('characters', [
    {
      id: 'character-odessa',
      projectId: 'cypress-project-1',
      name: 'Odessa',
      fields: {},
      createdAt: 1,
      updatedAt: 1
    }
  ]).then(() =>
    cy.putIndexedDbRecords('canonical_facts', [
      {
        id: 'fact-odessa-teleport',
        projectId: 'cypress-project-1',
        targetType: 'character',
        targetId: 'character-odessa',
        factType: 'ability',
        value: 'Teleportation',
        acceptedAt: 1,
        updatedAt: 1
      }
    ])
  ).then(() =>
    cy.putIndexedDbRecords('writingDocuments', [
      {
        id: 'scene-odessa-1',
        projectId: 'cypress-project-1',
        title: 'Odessa Scene One',
        content: 'Odessa crept through the corridor, alert for guards.',
        order: 10,
        createdAt: 1,
        updatedAt: 1
      },
      {
        id: 'scene-odessa-2',
        projectId: 'cypress-project-1',
        title: 'Odessa Scene Two',
        content: 'Odessa paused at the locked gate, unsure how to cross.',
        order: 11,
        createdAt: 2,
        updatedAt: 2
      },
      {
        id: 'scene-odessa-3',
        projectId: 'cypress-project-1',
        title: 'Odessa Scene Three',
        content: 'Odessa waited in the shadows until the patrol passed.',
        order: 12,
        createdAt: 3,
        updatedAt: 3
      }
    ])
  );
}

describe('Corkboard route', () => {
  beforeEach(() => {
    cy.viewport(1400, 1000);
    cy.visit('/');
    cy.seedSmokeProjectData();
    setSeededProjectToGeneralFiction();
    cy.reload();
    cy.contains('h2', 'Cypress Smoke Project').should('be.visible');
  });

  it('loads for general fiction and shares cards with the workspace modal', () => {
    cy.visit('/corkboard');
    cy.contains('h1', 'Corkboard').should('be.visible');
    cy.contains('[role="status"]', 'Corkboard ready').should('be.visible');
    cy.contains('button', 'Create first card').click();

    cy.get('input[placeholder="Chapter or sequence title"]').clear().type('Moonlit Betrayal');
    cy.get('textarea[placeholder*="What changes"]').clear().type('The alliance breaks at the river crossing.');
    cy.contains('label', 'Alpha Scene').find('input[type="checkbox"]').check();
    cy.contains('label', 'Beta Scene').find('input[type="checkbox"]').check();
    cy.contains('[role="status"]', 'Corkboard saved').should('be.visible');

    cy.contains('button', 'Story Dashboard').click();
    cy.contains('h2', 'Story observations').should('be.visible');
    cy.contains('h2', 'Scene rhythm').should('be.visible');
    cy.contains('h3', 'Moonlit Betrayal').should('be.visible');
    cy.contains('Progression and co-movement').should('not.exist');
    cy.contains('h2', 'Progression continuity').should('be.visible');
    cy.contains('No unused-solution or abandoned-progression-method candidates').should('be.visible');
    cy.contains('h2', 'Writing coach').should('be.visible');
    cy.contains('button', 'Ask the coach').should('be.visible').and('not.be.disabled');
    cy.viewport(800, 900);
    cy.contains('h2', 'Story observations').should('be.visible');
    cy.contains('h2', 'Chapter rollups').should('be.visible');
    cy.contains('button', 'Alpha Scene').first().click();
    cy.location('pathname').should('eq', '/workspace');
    cy.get('.tiptap[contenteditable="true"]').should('contain.text', 'Alpha content');

    cy.contains('h1', 'Writing Workspace').should('be.visible');
    cy.get('button[aria-label="Open quick Corkboard"]').click();
    cy.get('[role="dialog"][aria-label="Project corkboard"]').within(() => {
      cy.get('input[value="Moonlit Betrayal"]').should('be.visible');
      cy.contains('textarea', 'The alliance breaks at the river crossing.').should('be.visible');
    });
  });

  it('shows a progression continuity candidate and persists a dismissal across reload', () => {
    seedUnusedSolutionCandidate();
    cy.reload();
    cy.visit('/corkboard');
    cy.contains('button', 'Story Dashboard').click();
    cy.contains('h2', 'Progression continuity').should('be.visible');
    cy.contains('h3', 'Possible unused solution: Odessa').should('be.visible');
    cy.contains('Teleportation').should('be.visible');

    cy.contains('article', 'Possible unused solution: Odessa')
      .contains('button', 'Dismiss')
      .click();
    cy.contains('h3', 'Possible unused solution: Odessa').should('not.exist');
    cy.contains('All 1 candidate is dismissed.').should('be.visible');

    cy.reload();
    cy.contains('button', 'Story Dashboard').click();
    cy.contains('h2', 'Progression continuity').should('be.visible');
    cy.contains('h3', 'Possible unused solution: Odessa').should('not.exist');
    cy.contains('All 1 candidate is dismissed.').should('be.visible');

    cy.contains('button', 'Restore dismissed').click();
    cy.contains('h3', 'Possible unused solution: Odessa').should('be.visible');
  });
  it('sends the writing coach its craft reference material on a local Ollama run', () => {
    cy.intercept('POST', 'http://localhost:11434/api/chat', {
      statusCode: 200,
      headers: {'content-type': 'application/x-ndjson'},
      body: [
        JSON.stringify({message: {role: 'assistant', content: '## Rhythm\n\n**Vary** the scene lengths.'}}),
        JSON.stringify({done: true, done_reason: 'stop'})
      ].join('\n')
    }).as('localCoach');
    cy.setSeededProjectProvider('ollama');
    cy.visit('/corkboard');
    cy.contains('h1', 'Corkboard').should('be.visible');
    cy.contains('button', 'Story Dashboard').click();
    // Settings loaded and the Ollama model verified as local before asking.
    cy.contains('Runs on your local model').should('be.visible');
    cy.contains('button', 'Ask the coach').click();

    cy.wait('@localCoach').then(({request}) => {
      const [system] = request.body.messages as Array<{role: string; content: string}>;
      expect(system.role).to.equal('system');
      expect(system.content).to.contain('Relevant context from the project:');
      expect(system.content).to.contain('[Source: Craft reference material, not your canon - ');
    });
    cy.contains('h2', 'Rhythm').should('be.visible');
    cy.contains('p', 'Vary the scene lengths.').should('be.visible');

    // 4.108: the reply opens in the reading view, and the Source Note preview waits to be asked for.
    cy.contains('Pending action').should('not.exist');
    cy.get('button[aria-label="Expand reply in a reading view"]').click();
    cy.contains('[role="dialog"]', 'Assistant reply').within(() => {
      cy.contains('p', 'Vary the scene lengths.').should('be.visible');
      cy.contains('Continue the conversation').should('not.exist');
      cy.contains('button', 'Close').click();
    });
    cy.contains('button', 'Save as Source Note').click();
    cy.contains('Pending action').should('be.visible');
    cy.contains('button', 'Dismiss').click();
    cy.contains('Pending action').should('not.exist');
    cy.contains('button', 'Save as Source Note').click();
    cy.contains('button', 'Confirm action').click();
    cy.contains('Saved as Source Note').should('be.visible');
    cy.contains('button', 'Save as Source Note').should('not.exist');
  });

  it('moves a beat to another card, keeps an open edit, undoes, and survives reload', () => {
    const beat = (cardId: string, title: string, order: number) => ({
      id: `beat-${title.toLowerCase()}`, chapterCardId: cardId, title, notes: `${title} notes`,
      order, createdAt: 1, updatedAt: 1
    });
    const card = (id: string, title: string, order: number, plotPoints: unknown[]) => ({
      id, projectId: 'cypress-project-1', title, summary: '', status: 'planned',
      order, plotPoints, createdAt: 1, updatedAt: 1
    });
    cy.putIndexedDbRecords('corkboard_chapter_cards', [
      card('card-river', 'River Crossing', 0, ['Ambush', 'Betrayal', 'Escape'].map((title, order) => beat('card-river', title, order))),
      card('card-tower', 'The Tower', 1, [beat('card-tower', 'Arrival', 0)])
    ]);
    cy.visit('/corkboard');

    // The beat is open in the edit form when it moves.
    cy.contains('li', 'Betrayal notes').contains('button', 'Edit').click();
    cy.contains('label', 'Beat title').find('input').clear().type('Betrayal at dawn');
    cy.contains('li', 'Betrayal notes').contains('button', 'Move to card…').click();
    cy.focused().should('match', 'select').select('2. The Tower');
    cy.screenshot('beat-move-route-chooser', {capture: 'viewport'});
    cy.contains('li', 'Betrayal notes').contains('button', /^Move$/).click();
    cy.contains('li', 'Betrayal notes').should('not.exist');
    cy.contains('[role="status"]', '“Betrayal” moved to card 2, The Tower.').should('be.visible');
    cy.focused().should('have.text', 'Undo');
    cy.contains('button', 'Save Beat').click();
    cy.contains('[role="status"]', '“Betrayal at dawn” moved to card 2').should('be.visible');
    cy.screenshot('beat-move-route-notice', {capture: 'viewport'});

    cy.contains('button', 'Undo').click();
    cy.contains('[role="status"]', '“Betrayal at dawn” is back on card 1').should('be.visible');
    cy.contains('li', 'Betrayal notes').should('contain.text', 'Beat 2');
    cy.contains('li', 'Betrayal notes').contains('button', 'Move to card…').click();
    cy.focused().select('2. The Tower');
    cy.contains('li', 'Betrayal notes').contains('button', /^Move$/).click();
    cy.contains('[role="status"]', 'Saving corkboard').should('be.visible');
    cy.contains('[role="status"]', 'Corkboard saved').should('be.visible');

    cy.reload();
    cy.contains('li', 'Ambush notes').should('be.visible');
    cy.contains('li', 'Betrayal notes').should('not.exist');
    cy.contains('aside button', 'The Tower').click();
    cy.contains('li', 'Betrayal notes').should('contain.text', 'Beat 2').and('contain.text', 'Betrayal at dawn');

    cy.visit('/workspace');
    cy.get('button[aria-label="Open quick Corkboard"]').click();
    cy.get('[role="dialog"][aria-label="Project corkboard"]').within(() => {
      cy.get('input[value="Ambush"]').parent().contains('button', 'Move to card…').click();
      cy.focused().select('2. The Tower');
      cy.screenshot('beat-move-modal-chooser', {capture: 'viewport'});
      cy.contains('button', /^Move$/).click();
      cy.contains('[role="status"]', '“Ambush” moved to card 2, The Tower.').should('be.visible');
      cy.focused().should('have.text', 'Undo');
      cy.screenshot('beat-move-modal-notice', {capture: 'viewport'});
      cy.viewport(780, 900);
      cy.contains('button', 'Undo').should('be.visible');
      cy.get('input[value="Escape"]').parent().contains('button', 'Move to card…').click();
      cy.screenshot('beat-move-modal-narrow', {capture: 'viewport'});
    });
    cy.window().then((win) => {
      expect(win.document.documentElement.scrollWidth).to.be.at.most(win.innerWidth);
    });
  });

  it('keeps an edit made just before leaving the Corkboard', () => {
    cy.visit('/corkboard');
    cy.contains('button', 'Create first card').click();
    cy.contains('[role="status"]', 'Corkboard saved').should('be.visible');
    // One input event and the click run together, well inside the autosave delay.
    cy.window().then((win) => {
      const summary = win.document.querySelector<HTMLTextAreaElement>('textarea[placeholder*="What changes"]')!;
      const link = Array.from(win.document.querySelectorAll<HTMLElement>('nav a, nav button'))
        .find((element) => element.textContent?.includes('Workspace'))!;
      // The native setter, because React ignores an input event whose value it set itself.
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(summary), 'value')!.set!.call(summary, 'The bridge falls.');
      summary.dispatchEvent(new (win as unknown as typeof globalThis).Event('input', {bubbles: true}));
      link.click();
    });
    cy.contains('h1', 'Writing Workspace').should('be.visible');
    cy.visit('/corkboard');
    cy.get('textarea[placeholder*="What changes"]').should('have.value', 'The bridge falls.');
  });

  it('records when cards and beats happen without comparing it to the board order (4.116)', () => {
    const field = (label: RegExp) => cy.contains('label', label).find('input');
    cy.putIndexedDbRecords('corkboard_chapter_cards', [
      {id: 'when-now', projectId: 'cypress-project-1', title: 'The Salt Door', summary: '', status: 'planned', order: 0,
        plotPoints: [{id: 'when-beat', chapterCardId: 'when-now', title: 'The lock is open', order: 0, createdAt: 1, updatedAt: 1}],
        createdAt: 1, updatedAt: 1},
      {id: 'when-then', projectId: 'cypress-project-1', title: 'The First Key', when: 'Ten years earlier', summary: '',
        status: 'planned', order: 1, plotPoints: [], createdAt: 1, updatedAt: 1}
    ]);
    cy.visit('/corkboard');
    cy.contains('aside button', 'The Salt Door').click();
    field(/^When$/).type('Tue Dec 8, 5 p.m.');
    cy.contains('li', 'The lock is open').contains('button', 'Edit').click();
    field(/^When \(optional\)/).type('that night');
    cy.contains('button', 'Save Beat').click();
    field(/^When \(optional\)/).should('have.value', '');
    cy.contains('[role="status"]', 'Corkboard saved').should('be.visible');

    cy.reload();
    // Told in this order: the flashback stays second, and nothing remarks on it.
    cy.get('aside[aria-label="Chapter cards"] li').eq(0).should('contain.text', 'Tue Dec 8, 5 p.m.');
    cy.get('aside[aria-label="Chapter cards"] li').eq(1).should('contain.text', 'Ten years earlier');
    cy.contains('aside button', 'The Salt Door').click();
    cy.contains('li', 'The lock is open').should('contain.text', 'that night');
    cy.screenshot('corkboard-when', {capture: 'viewport'});

    cy.visit('/workspace');
    cy.get('button[aria-label="Open quick Corkboard"]').click();
    cy.get('[role="dialog"][aria-label="Project corkboard"]').within(() => {
      cy.get('input[aria-label="When, plot point 1"]').should('have.value', 'that night').clear().type('before dawn');
      field(/^When$/).should('have.value', 'Tue Dec 8, 5 p.m.');
      cy.contains('Corkboard saved').should('be.visible');
      cy.screenshot('corkboard-when-dialog', {capture: 'viewport'});
    });
    cy.visit('/corkboard');
    cy.contains('aside button', 'The Salt Door').click();
    cy.contains('li', 'The lock is open').should('contain.text', 'before dawn');
  });

  it('shows words in linked scenes against an optional target (4.118)', () => {
    cy.putIndexedDbRecords('corkboard_chapter_cards', [
      {id: 'words-one', projectId: 'cypress-project-1', title: 'The Salt Door', summary: '', status: 'planned', order: 0,
        plotPoints: [], createdAt: 1, updatedAt: 1},
      {id: 'words-two', projectId: 'cypress-project-1', title: 'River Crossing', summary: '', status: 'planned', order: 1,
        targetWords: 1500, plotPoints: [], createdAt: 1, updatedAt: 1}
    ]);
    cy.visit('/corkboard');
    cy.contains('aside button', 'River Crossing').should('contain.text', 'No linked scene · target 1,500');
    cy.contains('aside button', 'The Salt Door').should('not.contain.text', 'linked').click();
    cy.contains('No linked scene to count yet.').should('be.visible');

    cy.contains('label', 'Alpha Scene').find('input[type="checkbox"]').check();
    cy.contains('label', 'Word target').find('input').type('3,000').should('have.value', '3000');
    cy.contains('aside button', 'The Salt Door').contains(/^[\d,]+ of 3,000 words$/);
    cy.contains(/of 3,000 words, in 1 linked scene$/).scrollIntoView().should('be.visible');
    cy.contains('Targets add up to 4,500, on 2 of 2 cards').should('exist');
    cy.contains('[role="status"]', 'Corkboard saved').should('exist');
    cy.screenshot('corkboard-words', {capture: 'viewport'});

    cy.reload();
    cy.contains('aside button', 'The Salt Door').contains(/of 3,000 words$/);
    cy.contains('label', 'Word target').find('input').clear();
    cy.contains('aside button', 'The Salt Door').contains(/^[\d,]+ words?$/);
    cy.viewport(780, 900);
    cy.screenshot('corkboard-words-narrow', {capture: 'viewport'});
  });
});
