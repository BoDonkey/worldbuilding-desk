const OUTLINE = `# The plan

## Card 1. The Salt Door
**Status:** Draft. **Scene:** 01 - The Salt Door

**When:** Tue Dec 8, after 5 p.m.

**Summary:** Sera reaches the vault too late.

[PLANT 1] The door is open
Someone has been here first.

A second key
When: that night
She doesn't tell Tam.

**Missing:** Who has the key.

## Card 2. River Crossing

- **Ambush:** Three riders.
`;

describe('Corkboard outline import', () => {
  beforeEach(() => {
    cy.viewport(1400, 1000);
    cy.visit('/');
    cy.seedSmokeProjectData();
    cy.reload();
    cy.contains('strong', 'Cypress Smoke Project').should('be.visible');
    cy.putIndexedDbRecords('corkboard_chapter_cards', [{
      id: 'card-river', projectId: 'cypress-project-1', title: 'River Crossing', summary: 'Already planned.',
      status: 'planned', order: 0, plotPoints: [], createdAt: 1, updatedAt: 1
    }]);
    cy.visit('/corkboard');
    cy.contains('aside button', 'River Crossing').should('be.visible');
  });

  const openOutline = () => {
    cy.contains('button', 'Import Outline').click();
    cy.get('input[aria-label="Outline file"]').selectFile(
      {contents: Cypress.Buffer.from(OUTLINE), fileName: 'outline.md', mimeType: 'text/markdown'},
      {force: true}
    );
    cy.contains('[role="status"]', 'Found 2 cards and 3 beats.').should('be.visible');
  };

  it('previews an outline, adds the new cards, and keeps them after reload', () => {
    openOutline();
    cy.contains('[aria-label="Cards to import"] li', 'River Crossing').should('contain.text', 'already on the board')
      .find('input[type="checkbox"]').should('not.be.checked');
    cy.contains('[aria-label="Cards to import"] li', 'The Salt Door').find('summary').click();
    cy.contains('Someone has been here first.').should('be.visible');
    cy.contains('Missing: Who has the key.').scrollIntoView().should('be.visible');
    cy.screenshot('outline-import-preview', {capture: 'viewport'});
    cy.viewport(780, 900);
    cy.contains('button', 'Add 1 card').should('be.visible');
    cy.screenshot('outline-import-narrow', {capture: 'viewport'});
    cy.viewport(1400, 1000);
    cy.contains('button', 'Add 1 card').click();

    cy.contains('Added 1 card and 2 beats.').should('be.visible');
    cy.get('input[placeholder="Chapter or sequence title"]').should('have.value', 'The Salt Door');
    cy.contains('[role="status"]', 'Corkboard saved').should('be.visible');
    cy.reload();
    cy.get('aside[aria-label="Chapter cards"] button').should('have.length', 2);
    cy.contains('aside button', 'The Salt Door').should('contain.text', 'Draft').click();
    cy.contains('li', '[PLANT 1] The door is open').should('contain.text', 'Someone has been here first.');
    cy.contains('li', 'A second key').should('contain.text', 'that night');
    cy.contains('aside button', 'The Salt Door').should('contain.text', 'Tue Dec 8, after 5 p.m.');
  });

  it('undoes an import', () => {
    openOutline();
    cy.contains('[aria-label="Cards to import"] li', 'River Crossing').find('input[type="checkbox"]').check();
    cy.contains('button', 'Add 2 cards').click();
    cy.get('aside[aria-label="Chapter cards"] button').should('have.length', 3);
    cy.contains('button', 'Undo').click();
    cy.get('aside[aria-label="Chapter cards"] button').should('have.length', 1);
    cy.contains('[role="status"]', 'Corkboard saved').should('be.visible');
    cy.reload();
    cy.get('aside[aria-label="Chapter cards"] button').should('have.length', 1).and('contain.text', 'Already planned.');
  });
});
