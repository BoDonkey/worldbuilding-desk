import {seedCanvasReturnExperience} from '../support/worldCanvas';

describe('World Canvas', () => {
  beforeEach(() => {
    cy.viewport(1400, 1000);
    cy.visit('/');
    cy.seedSmokeProjectData();
    cy.reload();
    cy.contains('strong', 'Cypress Smoke Project').should('be.visible');
  });

  it('captures optional worldbuilding notes and restores them after reload', () => {
    cy.visit('/world-canvas');

    cy.contains('h1', 'World Canvas').should('be.visible');
    cy.contains(/Nothing here is canon/i).should('be.visible');
    cy.contains('h2', 'Characters').should('not.exist');
    cy.get('textarea[placeholder*="borrowed memories"]')
      .type('A river city trades years of memory for safe passage.');

    cy.contains('article', 'Inhabitants and societies').within(() => cy.contains('button', 'Bring into focus').click());
    cy.contains('label', 'Inhabitants and societies working sketch')
      .find('textarea')
      .type('Ferrymen remember every bargain, even when travelers do not.');

    cy.contains('article', 'Constraints and costs').within(() => {
      cy.contains('button', 'Bring into focus').click();
    });
    cy.contains('label', 'Constraints and costs working sketch')
      .find('textarea')
      .type('Every crossing costs a cherished memory.');

    const threads = [
      'Who records the memories that were traded?',
      'What happens when the river refuses a bargain?',
      'Which faction profits from forgotten crossings?'
    ];
    threads.forEach((thread, index) => {
      cy.get('#world-canvas-new-thread').type(thread);
      if (index === 0) cy.get('#world-canvas-thread-lens').select('Inhabitants and societies');
      cy.contains('button', 'Add open thread').click();
    });

    threads.forEach((thread) => cy.contains(thread).should('be.visible'));
    cy.contains('article', threads[1]).contains('label', 'Status').find('select').select('Settled');
    cy.contains('article', threads[2]).contains('label', 'Status').find('select').select('Set aside');
    cy.contains('Saving...').should('be.visible');
    cy.contains(/Saved at/).should('be.visible');

    cy.contains('article', 'Inhabitants and societies').within(() => cy.contains('button', 'Collapse').click());
    cy.contains('Saving...').should('be.visible');
    cy.contains(/Saved at/).should('be.visible');
    cy.reload();
    cy.get('textarea[placeholder*="borrowed memories"]')
      .should('have.value', 'A river city trades years of memory for safe passage.');
    cy.contains('article', 'Inhabitants and societies').within(() => {
      cy.contains('1 sketch · Ferrymen remember every bargain').should('be.visible');
      cy.contains('button', 'Bring into focus').click();
    });
    cy.contains('label', 'Inhabitants and societies working sketch')
      .find('textarea')
      .should('have.value', 'Ferrymen remember every bargain, even when travelers do not.');
    cy.contains('label', 'Constraints and costs working sketch')
      .find('textarea')
      .should('have.value', 'Every crossing costs a cherished memory.');
    cy.contains(threads[0]).should('be.visible');
    cy.contains('summary', 'Settled and set-aside history').click();
    cy.contains(threads[1]).should('be.visible');
    cy.contains(threads[2]).should('be.visible');

    cy.viewport(780, 900);
    cy.contains('h1', 'World Canvas').should('be.visible');
    cy.window().then((win) => {
      expect(win.document.documentElement.scrollWidth).to.be.at.most(win.innerWidth);
    });
  });

  it('marks an empty Open Thread as invalid without adding it', () => {
    cy.visit('/world-canvas');
    cy.contains('button', 'Add open thread').click();

    cy.get('#world-canvas-new-thread')
      .should('have.attr', 'aria-invalid', 'true')
      .and('have.attr', 'aria-describedby', 'world-canvas-thread-error');
    cy.contains('Enter an open thread before adding it.').should('be.visible');
  });

  it('moves lens ideas into Source Notes and the normal canon form', () => {
    cy.visit('/world-canvas');
    cy.contains('article', 'Places').within(() => cy.contains('button', 'Bring into focus').click());
    cy.contains('label', 'Places working sketch').find('textarea').type(
      'Name: Glass Citadel{enter}Background: A harbor fortress founded after the first beacon failed.'
    );
    cy.contains('article', 'Places').within(() => {
      cy.contains('button', 'Develop as Source Note').click();
      cy.contains('Source Note: Name: Glass Citadel').should('be.visible');
      cy.contains('button', 'Open').click();
    });

    cy.location('pathname').should('eq', '/lore');
    cy.contains('h2', 'Edit Source Note').should('be.visible');
    cy.get('[role="textbox"][contenteditable]').should('contain.text', 'From World Canvas — Places');
    cy.contains('button', 'Extract Candidates').click();
    cy.contains('[role="status"]', /Extracted \d+ entity proposal/).should('be.visible');

    cy.visit('/world-canvas');
    cy.contains('article', 'Places').within(() => {
      cy.contains('button', 'Propose canon anchor').click();
      cy.contains('label', 'Record name').find('input').clear().type('Glass Citadel');
      cy.contains('button', 'Open World Bible form').click();
    });
    cy.contains('h2', 'New Location').should('be.visible');
    cy.contains('label', 'Name').find('input').should('have.value', 'Glass Citadel');
    cy.contains('button', 'Create Entry').click();
    cy.contains('[role="status"]', 'Entry created.').should('be.visible');

    cy.visit('/world-canvas');
    cy.contains('article', 'Places').within(() => {
      cy.contains('World Bible: Glass Citadel').should('be.visible');
    });
  });

  it('keeps repeatable routed sketches and preserves cancelled composer text', () => {
    cy.visit('/world-canvas');
    cy.contains('article', 'Constraints and costs').within(() => {
      cy.contains('button', 'Bring into focus').click();
    });
    cy.contains('label', 'Constraints and costs working sketch').find('textarea')
      .type('Every crossing costs a cherished memory.');
    cy.contains('article', 'Constraints and costs').within(() => {
      cy.contains('button', 'Propose canon anchor').click();
      cy.contains('button', 'Cancel').click();
      cy.contains('label', 'Constraints and costs working sketch').find('textarea')
        .should('have.value', 'Every crossing costs a cherished memory.');
      cy.contains('button', 'Keep as Open Thread').click();
      cy.contains('button', 'Add another sketch').should('be.enabled').click();
      cy.contains('label', 'Constraints and costs working sketch').find('textarea')
        .type('The ferrymen can waive the price once in a lifetime.');
      cy.contains('button', 'Keep as Open Thread').click();
      cy.contains('button', 'Add another sketch').click();
      cy.contains('Sketches from this lens').should('be.visible');
      cy.contains('button', 'Every crossing costs a cherished memory.').click();
      cy.contains('label', 'Constraints and costs working sketch').find('textarea')
        .should('have.value', 'Every crossing costs a cherished memory.');
      cy.contains('Open Thread: Every crossing costs a cherished memory.').should('be.visible');
    });
    cy.contains('Saving...').should('be.visible');
    cy.contains(/Saved at/).should('be.visible');
    cy.reload();
    cy.contains('article', 'Constraints and costs').within(() => {
      cy.contains('label', 'Constraints and costs working sketch').find('textarea')
        .should('have.value', 'Every crossing costs a cherished memory.');
      cy.contains('Sketches from this lens').should('be.visible');
    });
  });

  it('snapshots and links the Core Idea without silently rewriting or duplicating it', () => {
    cy.visit('/world-canvas');
    cy.get('textarea[placeholder*="borrowed memories"]')
      .type('A city powered by borrowed memories.');
    cy.get('#world-canvas-premise-heading').parents('section').first().within(() => {
      cy.contains('button', 'Keep as Source Note').click();
      cy.contains('Source Note: A city powered by borrowed memories').should('be.visible');
      cy.contains('button', 'Keep as Source Note').should('be.disabled');
      cy.contains('button', 'Open').click();
    });
    cy.location('pathname').should('eq', '/lore');
    cy.get('[role="textbox"][contenteditable]').should('contain.text', 'From World Canvas — Core Idea')
      .and('contain.text', 'A city powered by borrowed memories.');

    cy.visit('/world-canvas');
    cy.get('textarea[placeholder*="borrowed memories"]')
      .type(' Its founders are forgotten.');
    cy.contains(/Saved at/).should('be.visible');
    cy.get('#world-canvas-premise-heading').parents('section').first().within(() => cy.contains('button', 'Open').click());
    cy.get('[role="textbox"][contenteditable]').should('contain.text', 'A city powered by borrowed memories.')
      .and('not.contain.text', 'Its founders are forgotten.');

    cy.visit('/world-canvas');
    cy.get('#world-canvas-premise-heading').parents('section').first().within(() => {
      cy.contains('button', 'Propose canon anchor').click();
      cy.contains('label', 'Record name').find('input').clear().type('The Borrowed City');
      cy.contains('button', 'Open World Bible form').click();
    });
    cy.contains('label', 'Name').find('input').should('have.value', 'The Borrowed City');
    cy.contains('button', 'Create Entry').click();
    cy.contains('[role="status"]', 'Entry created.').should('be.visible');
    cy.visit('/world-canvas');
    cy.get('#world-canvas-premise-heading').parents('section').first().within(() => {
      cy.contains('World Bible: The Borrowed City').should('be.visible');
    });
  });

  it('removes Worth a Look and migrates old questions without age warnings', () => {
    cy.visit('/world-canvas');
    cy.window().then(seedCanvasReturnExperience);
    cy.reload();

    cy.contains('From saved material').should('not.exist');
    cy.contains('Other records').should('not.exist');
    cy.contains('Worth a look').should('not.exist');
    cy.contains('This question has stayed open for more than 30 days.').should('not.exist');
    cy.contains('Who first opened the Salt Door?').should('be.visible');

    cy.viewport(780, 900);
    cy.contains('article', 'Inhabitants and societies').should('be.visible');
    cy.window().then((win) => {
      expect(win.document.documentElement.scrollWidth).to.be.at.most(win.innerWidth);
    });
  });

  it('pins, restores, opens, and unpins both Reference Palette source types', () => {
    cy.visit('/world-canvas');
    cy.window().then(seedCanvasReturnExperience);
    cy.reload();

    cy.contains('summary', 'Suggested references').click();
    cy.contains('[data-canvas-reference]', 'Sera Kestrel').within(() => {
      cy.contains('Accepted canon').should('be.visible');
      cy.contains('button', 'Pin').click();
    });
    cy.contains('[role="status"]', 'Reference pinned.').should('be.visible');
    cy.contains('[data-canvas-reference]', 'Faction Notes — The Cinder Compact').within(() => {
      cy.contains('Source material').should('be.visible');
      cy.contains('button', 'Pin').click();
    });
    cy.contains('[role="status"]', 'Reference pinned.').should('be.visible');

    cy.reload();
    cy.contains('h4', 'Pinned references').parent().within(() => {
      cy.contains('[data-canvas-reference]', 'Sera Kestrel').should('be.visible');
      cy.contains('[data-canvas-reference]', 'Faction Notes — The Cinder Compact').should('be.visible');
    });
    cy.contains('[data-canvas-reference]', 'Sera Kestrel').within(() => cy.contains('button', 'Open').click());
    cy.location('pathname').should('eq', '/world-bible');

    cy.visit('/world-canvas');
    cy.contains('[data-canvas-reference]', 'Faction Notes — The Cinder Compact').within(() => cy.contains('button', 'Open').click());
    cy.location('pathname').should('eq', '/lore');

    cy.visit('/world-canvas');
    cy.contains('[data-canvas-reference]', 'Sera Kestrel').within(() => cy.contains('button', 'Unpin').click());
    cy.contains('[role="status"]', 'Reference unpinned.').should('be.visible');
    cy.contains('[data-canvas-reference]', 'Faction Notes — The Cinder Compact').within(() => cy.contains('button', 'Unpin').click());
    cy.contains('[role="status"]', 'Reference unpinned.').should('be.visible');
    cy.reload();
    cy.contains('No pinned references yet.').should('be.visible');

    cy.viewport(780, 900);
    cy.contains('h3', 'Reference Palette').should('be.visible');
    cy.window().then((win) => {
      expect(win.document.documentElement.scrollWidth).to.be.at.most(win.innerWidth);
    });
  });
});
