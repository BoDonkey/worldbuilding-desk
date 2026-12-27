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

  it('shows one links box and one beat list however often the card changes (4.122)', () => {
    ['River Crossing', 'The Debt', 'The Salt Door', 'The Debt'].forEach((title) => {
      cy.contains('aside button', title).click();
      cy.get('input[placeholder="Chapter or sequence title"]').should('have.value', title);
      cy.get('label').filter((_, label) => label.textContent === 'Characters, places, and tags').should('have.length', 1);
      cy.get('button').filter((_, button) => button.textContent === 'New Beat').should('have.length', 1);
    });
  });

  it('shows a link whose record is gone, and lets it be removed', () => {
    cy.contains('aside button', 'The Debt').click();
    cy.get('button[aria-label="Remove Deleted record"]').click();
    cy.contains('Deleted record').should('not.exist');
    saved();
  });

  it('shows chapters against characters and tags, and opens one from a cell (4.119)', () => {
    cy.putIndexedDbRecords('entities', [
      ...Array.from({length: 15}, (_, index) => entity(`grid-c${index}`, `Character ${index + 1}`, 'links-characters'))
    ]);
    cy.putIndexedDbRecords('corkboard_chapter_cards', Array.from({length: 20}, (_, index) => ({
      id: `grid-${index}`, projectId, title: `Chapter number ${index + 1} of a long story`, summary: '', status: 'planned', order: 10 + index,
      viewpointEntityId: index % 2 ? 'grid-c0' : 'grid-c1',
      plotPoints: [
        beat(`grid-b${index}`, `grid-${index}`, 0, `Beat of ${index + 1}`, {entityIds: [`grid-c${index % 15}`], tags: [`clue ${(index % 11) + 1}`]})
      ],
      ...times
    })));
    cy.visit('/corkboard');
    cy.contains('button', /^Grid$/).click();
    const table = () => cy.get('[role="region"][aria-label="Chapters and characters"]');
    table().find('tbody tr').should('have.length', 23);
    table().find('thead th').should('have.length', 16).eq(1).should('have.text', 'Character 1');
    table().find('thead th').last().should('have.text', 'Character 15');
    table().contains('tbody tr', '1. The Salt Door').find('td button').should('not.exist');
    table().contains('tbody tr', '4. Chapter number 1 of').find('td button').should('have.length', 2);
    cy.screenshot('corkboard-grid', {capture: 'viewport'});

    // The chapter names stay in view when the grid is scrolled sideways, and the page itself does not scroll.
    table().scrollTo('topRight');
    table().contains('tbody th', '4. Chapter number 1 of').should('be.visible');
    cy.viewport(780, 900);
    cy.document().then((page) => expect(page.documentElement.scrollWidth).to.be.at.most(780));
    cy.screenshot('corkboard-grid-narrow', {capture: 'viewport'});
    cy.viewport(1400, 1000);

    cy.get('[role="group"][aria-label="Columns"]').contains('button', 'Tags').click();
    cy.get('thead th').then((heads) => {
      expect([...heads].slice(1, 4).map((head) => head.textContent)).to.deep.equal(['#clue 1', '#clue 2', '#clue 3']);
    });
    cy.contains('thead th', '#clue 1').should('be.visible');
    cy.get('[role="region"][aria-label="Chapters and tags"]').its('0.scrollLeft').should('eq', 0);
    cy.screenshot('corkboard-grid-tags', {capture: 'viewport'});
    cy.get('button[aria-label="Open chapter 4, Chapter number 1 of a long story: clue 1, in 1 beat"]')
      .should('have.attr', 'title', 'Beat of 1').click();
    cy.get('input[placeholder="Chapter or sequence title"]').should('have.value', 'Chapter number 1 of a long story');
    // The chosen columns are kept for the next look.
    cy.contains('button', /^Grid$/).click();
    cy.get('[role="group"][aria-label="Columns"]').contains('button', 'Tags').should('have.attr', 'aria-pressed', 'true');
  });
});
