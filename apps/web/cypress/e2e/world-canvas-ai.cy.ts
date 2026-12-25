import {seedCanvasReturnExperience} from '../support/worldCanvas';

// Apart from world-canvas.cy.ts because the test browser ran out of memory running both in one file.
describe('World Canvas AI help', () => {
  beforeEach(() => {
    cy.viewport(1400, 1000);
    cy.visit('/');
    cy.seedSmokeProjectData();
    cy.reload();
    cy.contains('strong', 'Cypress Smoke Project').should('be.visible');
  });

  describe('brainstorming', () => {
    const ANTHROPIC_STREAM = 'https://api.anthropic.com/v1/messages';
    const anthropicReply = (text: string) => ({
      statusCode: 200,
      headers: {'content-type': 'text/event-stream'},
      body: [
        `data: ${JSON.stringify({type: 'content_block_delta', delta: {type: 'text_delta', text}})}`,
        'data: [DONE]',
        ''
      ].join('\n\n')
    });

    const openFactionsLens = () => {
      cy.visit('/world-canvas');
      cy.window().then(seedCanvasReturnExperience);
      cy.reload();
      cy.contains('article', 'Factions and institutions').within(() => {
        cy.contains('button', 'Bring into focus').click();
      });
      cy.contains('label', 'Factions and institutions working sketch')
        .find('textarea')
        .type('The Compact trades in forgotten crossings.');
    };

    it('explains the missing provider and links to Settings without sending anything', () => {
      cy.intercept('POST', ANTHROPIC_STREAM, cy.spy().as('providerRequest'));
      openFactionsLens();

      cy.contains('section', 'Brainstorm: Factions and institutions').within(() => {
        cy.contains('Anthropic API key is missing').should('be.visible');
        cy.contains('a', 'Open Settings').should('have.attr', 'href', '/settings');
        cy.contains('button', 'Ask for tensions and questions').should('be.disabled');
      });
      cy.get('@providerRequest').should('not.have.been.called');
    });

    it('asks once, then keeps, adds, and dismisses ideas one at a time', () => {
      cy.window().then((win) => win.localStorage.setItem('anthropic_api_key', 'cypress-test-key'));
      cy.intercept('POST', ANTHROPIC_STREAM, anthropicReply(JSON.stringify({
        items: [
          {kind: 'tension', text: 'The Compact profits when travelers forget the toll.'},
          {kind: 'question', text: 'Who audits the memories the Compact collects?'},
          {kind: 'alternative', text: 'What if the river, not the Compact, sets the price?'}
        ]
      }))).as('brainstorm');
      openFactionsLens();

      cy.contains('section', 'Brainstorm: Factions and institutions').within(() => {
        cy.contains('to Anthropic’s servers').should('be.visible');
        cy.contains("Costs 1 of this project's 20 daily AI consultations").should('be.visible');
        cy.contains('button', 'Ask for tensions and questions').click();
      });

      cy.wait('@brainstorm').then(({request}) => {
        const body = JSON.stringify(request.body);
        expect(body).to.contain('EXPLORATORY — NOT CANON');
        expect(body).to.contain('The Compact trades in forgotten crossings.');
        expect(body).to.contain('The Cinder Compact');
        // Canon travels as names only: seeded Source Note text never reaches the provider.
        expect(body).not.to.contain('Compact notes');
      });
      cy.get('@brainstorm.all').should('have.length', 1);

      cy.contains('section', 'Brainstorm: Factions and institutions').within(() => {
        cy.contains('19 left').should('be.visible');
        cy.contains('to Anthropic’s servers').should('not.exist');
        cy.contains('li', 'The Compact profits').within(() => {
          cy.contains('button', 'Keep as Source Note').click();
        });
        cy.contains('li', 'The Compact profits').should('not.exist');
        cy.contains('li', 'Who audits the memories').within(() => {
          cy.contains('button', 'Keep as Open Thread').click();
        });
        cy.contains('li', 'What if the river').within(() => {
          cy.contains('button', 'Dismiss').click();
        });
        cy.get('li').should('not.exist');
      });

      cy.contains('article', 'Factions and institutions')
        .contains('Source Note: The Compact profits when travelers forget the toll')
        .should('be.visible');
      cy.contains('article', 'Who audits the memories the Compact collects?')
        .should('contain.text', 'From World Canvas brainstorm');
      cy.contains(/Saved at/).should('be.visible');

      cy.reload();
      cy.contains('article', 'Who audits the memories the Compact collects?')
        .should('contain.text', 'From World Canvas brainstorm');
      cy.contains('What if the river, not the Compact, sets the price?').should('not.exist');

      cy.contains('article', 'Factions and institutions')
        .contains('Source Note: The Compact profits')
        .within(() => cy.contains('button', 'Open').click());
      cy.location('pathname').should('eq', '/lore');
      cy.contains('h2', 'Edit Source Note').should('be.visible');
      cy.get('[role="textbox"][contenteditable]').should(
        'contain.text',
        'From World Canvas brainstorm — Factions and institutions (Tension)'
      );
      // A kept suggestion is model text; the note says so where the author reads and reviews it.
      cy.contains('Parts of it may have been written by a model, not by you.').should('be.visible');
      cy.contains('article', 'The Compact profits').should('contain.text', 'From an AI session');
    });

    describe('on a local model', () => {
      const OLLAMA_CHAT = 'http://localhost:11434/api/chat';
      // Ollama streams newline-delimited JSON: thinking fragments first, then the answer.
      const ndjson = (thinking: string[], answer: string) => [
        ...thinking.map((text) => JSON.stringify({message: {role: 'assistant', content: '', thinking: text}})),
        JSON.stringify({message: {role: 'assistant', content: answer}}),
        JSON.stringify({done: true, done_reason: 'stop'})
      ].join('\n');

      const openLocalFactionsLens = () => {
        cy.visit('/world-canvas');
        cy.setSeededProjectProvider('ollama');
        cy.window().then(seedCanvasReturnExperience);
        cy.reload();
        cy.contains('article', 'Factions and institutions').within(() => {
          cy.contains('button', 'Bring into focus').click();
        });
      };

      it('streams with no response cap and shows the thinking apart from the answer', () => {
        cy.intercept('POST', OLLAMA_CHAT, {
          statusCode: 200,
          headers: {'content-type': 'application/x-ndjson'},
          body: ndjson(
            ['The author wants tensions', ' about the Compact.'],
            JSON.stringify({items: [{kind: 'question', text: 'Who audits the Compact?'}]})
          )
        }).as('localBrainstorm');
        openLocalFactionsLens();

        cy.contains('section', 'Brainstorm: Factions and institutions').within(() => {
          cy.contains('Nothing leaves this computer').should('be.visible');
          cy.contains('button', 'Ask for tensions and questions').click();
        });
        cy.wait('@localBrainstorm').then(({request}) => {
          expect(request.body.stream).to.equal(true);
          expect(request.body.options?.num_predict).to.equal(undefined);
          expect(request.body).not.to.have.property('think');
        });

        cy.contains('section', 'Brainstorm: Factions and institutions').within(() => {
          cy.contains('li', 'Who audits the Compact?').should('be.visible');
          cy.contains(/^Finished in \d+:\d{2}\.$/).should('be.visible');
          cy.contains('summary', 'Show thinking (7 words)').click();
          cy.contains('The author wants tensions about the Compact.').should('be.visible');
          cy.get('li').should('have.length', 1);
        });
      });

      it('lets the author stop a slow run', () => {
        cy.intercept('POST', OLLAMA_CHAT, {
          statusCode: 200,
          headers: {'content-type': 'application/x-ndjson'},
          body: ndjson([], JSON.stringify({items: [{kind: 'question', text: 'Too late?'}]})),
          delay: 15000
        }).as('slowBrainstorm');
        openLocalFactionsLens();

        cy.contains('section', 'Brainstorm: Factions and institutions').within(() => {
          cy.contains('button', 'Ask for tensions and questions').click();
          cy.contains('[role="status"]', 'Waiting for the model…').should('be.visible');
          cy.contains('button', 'Asking...').should('be.disabled');
          cy.contains('button', 'Stop').click();
          cy.contains(/^Stopped after 0:\d{2}\.$/).should('be.visible');
          cy.contains('[role="alert"]', 'Stopped before the model finished').should('be.visible');
          cy.contains('button', 'Ask for tensions and questions').should('be.enabled');
          cy.contains('Too late?').should('not.exist');
        });
      });
    });

    it('shows the fallback message for a malformed reply and adds nothing', () => {
      cy.window().then((win) => win.localStorage.setItem('anthropic_api_key', 'cypress-test-key'));
      cy.intercept(
        'POST',
        ANTHROPIC_STREAM,
        anthropicReply('Here are some thoughts about the Compact and its tolls.')
      ).as('brainstorm');
      openFactionsLens();

      cy.contains('section', 'Brainstorm: Factions and institutions').within(() => {
        cy.contains('button', 'Ask for tensions and questions').click();
        cy.contains('[role="alert"]', 'could not be read as a brainstorm list').should('be.visible');
        cy.get('li').should('not.exist');
      });
      cy.contains('article', 'Factions and institutions')
        .contains('Source Note: Here are some')
        .should('not.exist');
    });
  });

  describe('craft-guided coaching', () => {
    const ANTHROPIC_STREAM = 'https://api.anthropic.com/v1/messages';
    const OLLAMA_CHAT = 'http://localhost:11434/api/chat';
    const anthropicReply = (text: string) => ({
      statusCode: 200,
      headers: {'content-type': 'text/event-stream'},
      body: [
        `data: ${JSON.stringify({type: 'content_block_delta', delta: {type: 'text_delta', text}})}`,
        'data: [DONE]',
        ''
      ].join('\n\n')
    });
    const coreIdeaSection = () => cy.get('#world-canvas-premise-heading').parents('section').first();

    const openSeededCanvas = () => {
      cy.visit('/world-canvas');
      cy.window().then(seedCanvasReturnExperience);
      cy.reload();
    };

    it('explains the missing provider and cannot send a coaching request', () => {
      cy.intercept('POST', ANTHROPIC_STREAM, cy.spy().as('coachingRequest'));
      openSeededCanvas();
      cy.get('textarea[placeholder*="borrowed memories"]').type('A city survives by trading memories.');

      coreIdeaSection().within(() => {
        cy.contains('summary', 'Craft-guided coaching').click();
        cy.contains('Anthropic API key is missing').should('be.visible');
        cy.contains('a', 'Open Settings').should('have.attr', 'href', '/settings');
        cy.contains('button', 'Help me focus this').should('be.disabled');
      });
      cy.get('@coachingRequest').should('not.have.been.called');
    });

    it('discloses hosted data and keeps a validated wording proposal unchanged until confirmation', () => {
      const original = 'A city survives by trading memories.';
      const proposed = 'A city buys survival with the memories that define its people.';
      cy.window().then((win) => win.localStorage.setItem('anthropic_api_key', 'cypress-test-key'));
      cy.intercept('POST', ANTHROPIC_STREAM, anthropicReply(JSON.stringify({
        observations: [{
          pattern: 'Setting as pressure',
          application: 'Make the exchange create an ongoing cost rather than background decoration.'
        }],
        proposal: {kind: 'replacement', text: proposed}
      }))).as('canvasCoaching');
      openSeededCanvas();

      cy.contains('summary', 'Suggested references').click();
      cy.contains('[data-canvas-reference]', 'Sera Kestrel').within(() => cy.contains('button', 'Pin').click());
      cy.contains('[data-canvas-reference]', 'Faction Notes — The Cinder Compact').within(() => cy.contains('button', 'Pin').click());
      cy.get('textarea[placeholder*="borrowed memories"]').type(original);

      coreIdeaSection().within(() => {
        cy.contains('summary', 'Craft-guided coaching').click();
        cy.contains('focused Canvas text').should('be.visible');
        cy.contains('Source Note text and manuscript prose are not sent').should('be.visible');
        cy.contains('span', 'Sera Kestrel').prev('input[type="checkbox"]').check();
        cy.contains('span', 'Faction Notes — The Cinder Compact').prev('input[type="checkbox"]').check();
        cy.contains('button', 'Suggest clearer wording').click();
      });

      cy.wait('@canvasCoaching').then(({request}) => {
        const body = JSON.stringify(request.body);
        expect(body).to.contain(original);
        expect(body).to.contain('Sera Kestrel');
        expect(body).to.contain('Source Note title only: Faction Notes — The Cinder Compact');
        expect(body).to.contain('NOT CANON');
        expect(body).not.to.contain('Compact notes');
      });

      coreIdeaSection().within(() => {
        cy.get('textarea').should('have.value', original);
        cy.contains('Setting as pressure').should('be.visible');
        cy.contains('Current text').should('be.visible');
        cy.contains('Proposed text').should('be.visible');
        cy.contains(proposed).should('be.visible');
        cy.contains('summary', 'Craft reference material (not your canon)').should('be.visible');
        cy.contains('button', 'Confirm action').click();
        cy.get('textarea').should('have.value', proposed);
      });
    });

    it('stops a slow local coaching run without writing to the Canvas', () => {
      const original = 'A city survives by trading memories.';
      cy.intercept('POST', OLLAMA_CHAT, {
        statusCode: 200,
        headers: {'content-type': 'application/x-ndjson'},
        body: [
          JSON.stringify({message: {role: 'assistant', content: JSON.stringify({
            observations: [{pattern: 'Pressure', application: 'Make the cost recur.'}],
            proposal: {kind: 'replacement', text: 'Too late.'}
          })}}),
          JSON.stringify({done: true, done_reason: 'stop'})
        ].join('\n'),
        delay: 15000
      }).as('slowCanvasCoaching');
      cy.visit('/world-canvas');
      cy.setSeededProjectProvider('ollama');
      cy.reload();
      cy.get('textarea[placeholder*="borrowed memories"]').type(original);

      coreIdeaSection().within(() => {
        cy.contains('summary', 'Craft-guided coaching').click();
        cy.contains('Runs locally').should('be.visible');
        cy.contains('button', 'Help me focus this').click();
        cy.contains('[role="status"]', 'Waiting for the model…').should('be.visible');
        cy.contains('button', 'Stop').click();
        cy.contains('[role="alert"]', 'Stopped before the coach finished').should('be.visible');
        cy.get('textarea').should('have.value', original);
        cy.contains('Too late.').should('not.exist');
      });
    });
  });
});
