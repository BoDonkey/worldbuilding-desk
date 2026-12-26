const projectId = 'cypress-project-1';
const times = {createdAt: 1, updatedAt: 1};
const category = (id: string, name: string, kind: string) =>
  ({id, projectId, kind, name, slug: name.toLowerCase(), fieldSchema: [], createdAt: 1});
const entity = (id: string, name: string, categoryId: string) =>
  ({id, projectId, categoryId, name, fields: {}, links: [], ...times});
const beat = (id: string, chapterCardId: string, order: number, title: string, extra = {}) =>
  ({id, chapterCardId, title, order, ...times, ...extra});

describe('Corkboard characters, places, and tags (4.117)', () => {
  beforeEach(() => {
    cy.viewport(1400, 1000);
    cy.visit('/');
    cy.seedSmokeProjectData();
    cy.reload();
    cy.contains('strong', 'Cypress Smoke Project').should('be.visible');
    cy.putIndexedDbRecords('entityCategories', [
      category('links-characters', 'Characters', 'character'), category('links-places', 'Locations', 'general')
    ]);
    cy.putIndexedDbRecords('entities', [
      entity('links-sera', 'Sera Vale', 'links-characters'), entity('links-tam', 'Tam', 'links-characters'),
      entity('links-vault', 'Salt Vault', 'links-places')
    ]);
    cy.putIndexedDbRecords('corkboard_chapter_cards', [
      {id: 'links-one', projectId, title: 'The Salt Door', summary: 'POV Sera. She reaches the Salt Vault.', status: 'planned', order: 0,
        plotPoints: [beat('links-b1', 'links-one', 0, 'Tam has a key'), beat('links-b2', 'links-one', 1, 'The lamp goes out')], ...times},
      {id: 'links-two', projectId, title: 'River Crossing', summary: '', status: 'planned', order: 1, plotPoints: [], ...times},
      {id: 'links-three', projectId, title: 'The Debt', summary: '', status: 'planned', order: 2, entityIds: ['links-deleted'],
        plotPoints: [beat('links-b3', 'links-three', 0, 'Payment', {tags: ['the key']})], ...times}
    ]);
    cy.visit('/corkboard');
    cy.contains('aside button', 'The Salt Door').click();
  });

  const cards = () => cy.get('aside[aria-label="Chapter cards"] li');
  const saved = () => cy.contains('[role="status"]', 'Corkboard saved').should('be.visible');

  it('links, tags, and filters, and keeps them after reload', () => {
    cy.contains('label', 'Viewpoint').find('select').select('Sera Vale');
    cy.get('[aria-label="Names found on this card"]').within(() => {
      cy.contains('button', 'Link Salt Vault').should('contain.text', '(card)');
      cy.contains('button', 'Sera Vale').should('not.exist');
      cy.contains('button', 'Link Tam').should('contain.text', '(1 beat)').click();
    });
    cy.contains('li', 'Tam has a key').find('ul').should('contain.text', 'Tam');

    cy.contains('label', /^Characters, places, and tags$/).parent().within(() => {
      cy.get('input').type('salt vault');
      cy.contains('button', 'Add link').click();
      cy.get('input').type('Debt{enter}');
      cy.get('li').should('have.length', 2);
    });
    cy.get('[aria-label="Names found on this card"]').should('not.exist');

    // Typed in the beat form and saved without pressing Add.
    cy.contains('li', 'The lamp goes out').contains('button', 'Edit').click();
    cy.contains('label', 'Characters, places, and tags (optional)').parent().find('input').type('The Key');
    cy.contains('button', 'Save Beat').click();
    cy.contains('li', 'The lamp goes out').should('contain.text', '#the key');
    saved();
    cy.screenshot('corkboard-links', {capture: 'viewport'});

    cy.reload();
    cards().should('have.length', 3);
    cy.contains('summary', 'Filter').click();
    cy.get('[aria-label="Tags"]').contains('button', 'the key').should('contain.text', '2').click();
    cards().should('have.length', 2).eq(1).should('contain.text', 'Ch 3');
    cy.contains('[role="status"]', 'Showing 2 of 3: the key').should('be.visible');
    cy.contains('aside button', 'The Salt Door').click();
    cy.contains('li', 'The lamp goes out').should('contain.text', 'Matches the filter');
    cy.contains('li', 'Tam has a key').should('not.contain.text', 'Matches the filter');
    cy.get('[aria-label="Viewpoint"]').contains('button', 'Sera Vale').click();
    cards().should('have.length', 1);
    cy.screenshot('corkboard-links-filter', {capture: 'viewport'});
    cy.viewport(780, 900);
    cy.screenshot('corkboard-links-narrow', {capture: 'fullPage'});
    cy.viewport(1400, 1000);
    cy.contains('button', 'Clear filter').click();
    cards().should('have.length', 3);
  });

  it('shows a link whose record is gone, and lets it be removed', () => {
    cy.contains('aside button', 'The Debt').click();
    cy.get('button[aria-label="Remove Deleted record"]').click();
    cy.contains('Deleted record').should('not.exist');
    saved();
  });
});
