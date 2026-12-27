describe('Corkboard story days (4.120)', () => {
  const projectId = 'cypress-project-1';
  const times = {createdAt: 1, updatedAt: 1};
  const beat = (id: string, chapterCardId: string, title: string, when?: string) =>
    ({id, chapterCardId, title, when, order: 0, ...times});
  const card = (id: string, order: number, title: string, when?: string, plotPoints: unknown[] = []) =>
    ({id, projectId, title, when, summary: '', status: 'planned', order, plotPoints, ...times});

  beforeEach(() => {
    cy.viewport(1400, 1000);
    cy.visit('/');
    cy.seedSmokeProjectData();
    cy.reload();
    cy.contains('strong', 'Cypress Smoke Project').should('be.visible');
    cy.putIndexedDbRecords('corkboard_chapter_cards', [
      card('days-one', 0, 'The Salt Door', 'Tue Dec 8, morning'),
      card('days-two', 1, 'River Crossing', 'Tue Dec 8, after 5 p.m.', [beat('days-b1', 'days-two', 'The bridge falls', '5 p.m.')]),
      card('days-three', 2, 'The Debt', 'ten years earlier', [beat('days-b2', 'days-three', 'The letter arrives', 'Tue Dec 8, dawn')]),
      card('days-four', 3, 'No date yet')
    ]);
    cy.visit('/corkboard');
    cy.contains('button', /^Story Days$/).click();
  });

  const days = () => cy.get('ol[aria-label="Story days"] > li');
  const names = (expected: string[]) => cy.get('ol[aria-label="Story days"] input').should((inputs) => {
    expect([...inputs].map((input) => (input as HTMLInputElement).value)).to.deep.equal(expected);
  });
  const reopen = () => {
    cy.reload();
    cy.contains('button', /^Story Days$/).click();
  };

  it('suggests days, saves them only when kept, and lets the author arrange them', () => {
    cy.contains('button', 'Suggest days from When').click();
    names(['Tue Dec 8', 'ten years earlier']);
    days().eq(0).should('contain.text', 'Ch 1: The Salt Door').and('contain.text', 'Ch 3, beat 1: The letter arrives');
    cy.contains('[role="status"]', 'Nothing is saved yet').should('be.visible');
    cy.screenshot('corkboard-days-suggested', {capture: 'viewport'});

    // Leaving asks first, and suggestions that are not kept are not stored.
    cy.contains('button', /^Planning$/).click();
    cy.contains('The suggested story days are not saved').should('be.visible');
    cy.contains('button', 'Keep editing').click();
    names(['Tue Dec 8', 'ten years earlier']);
    reopen();
    cy.contains('button', 'Suggest days from When').should('be.visible');
    days().should('not.exist');

    cy.contains('button', 'Suggest days from When').click();
    cy.contains('button', 'Keep these days').click();
    cy.contains('button', 'Suggest days').should('not.exist');
    cy.get('button[aria-label="Move ten years earlier up"]').click();
    names(['ten years earlier', 'Tue Dec 8']);
    cy.get('ol[aria-label="Story days"] input').first().clear().type('The past{enter}');
    cy.get('button[aria-label="Move Ch 2: River Crossing up"]').click();

    // A chapter on a second day stays on the first.
    cy.get('button[aria-label="Add a chapter or beat… to The past"]').click();
    cy.get('select[aria-label="Add a chapter or beat… to The past"]').select('Ch 1: The Salt Door');
    cy.contains('button', /^Add$/).click();
    days().eq(0).should('contain.text', 'Ch 1: The Salt Door');
    days().eq(1).should('contain.text', 'Ch 1: The Salt Door');

    cy.get('section[aria-label="Not on a day"]').should('contain.text', 'The bridge falls').and('contain.text', 'No date yet');
    cy.get('button[aria-label="Put on a day… Ch 4: No date yet"]').click();
    cy.get('select[aria-label="Put on a day… Ch 4: No date yet"]').select('The past');
    cy.contains('button', /^Put$/).click();
    cy.get('section[aria-label="Not on a day"]').should('not.contain.text', 'No date yet');

    reopen();
    names(['The past', 'Tue Dec 8']);
    days().eq(0).should('contain.text', 'No date yet');
    days().eq(1).find('li').first().should('contain.text', 'River Crossing');
    cy.screenshot('corkboard-days', {capture: 'viewport'});
    cy.viewport(780, 900);
    cy.document().then((page) => expect(page.documentElement.scrollWidth).to.be.at.most(780));
    cy.screenshot('corkboard-days-narrow', {capture: 'viewport'});
    cy.viewport(390, 844);
    cy.document().then((page) => expect(page.documentElement.scrollWidth).to.be.at.most(390));
    cy.screenshot('corkboard-days-phone', {capture: 'fullPage'});
    cy.viewport(1400, 1000);

    // The board keeps the order the story is told.
    cy.contains('button', /^Ch 3: The Debt$/).click();
    cy.get('input[placeholder="Chapter or sequence title"]').should('have.value', 'The Debt');
    cy.get('aside[aria-label="Chapter cards"] li').eq(0).should('contain.text', 'The Salt Door');
    cy.get('aside[aria-label="Chapter cards"] li').eq(2).should('contain.text', 'The Debt');
  });

  it('adds a chapter card above or below the open one (4.122)', () => {
    cy.contains('button', /^Planning$/).click();
    const cards = () => cy.get('aside[aria-label="Chapter cards"] li');
    cards().contains('River Crossing').click();
    cy.contains('button', 'Add Above').click();
    cy.focused().should('have.attr', 'placeholder', 'Chapter or sequence title').and('have.value', '').type('The Ferry');
    cy.contains('button', 'Add Below').click();
    cy.focused().should('have.value', '').type('The Toll');
    cy.screenshot('corkboard-card-add', {capture: 'viewport'});
    cy.contains('[role="status"]', 'Corkboard saved').should('be.visible');
    cy.reload();
    cards().should('have.length', 6);
    ['The Salt Door', 'The Ferry', 'The Toll', 'River Crossing'].forEach((title, index) => {
      cards().eq(index).should('contain.text', title);
    });
  });

  it('makes, merges, and removes days by hand', () => {
    cy.contains('button', 'New Day').click();
    cy.contains('button', 'New Day').click();
    names(['', '']);
    cy.get('ol[aria-label="Story days"] input').eq(0).type('Morning{enter}');
    cy.get('ol[aria-label="Story days"] input').eq(1).type('Night{enter}');
    cy.get('button[aria-label="Put on a day… Ch 1: The Salt Door"]').click();
    cy.get('select[aria-label="Put on a day… Ch 1: The Salt Door"]').select('Night');
    cy.contains('button', /^Put$/).click();
    cy.get('button[aria-label="Merge into… Night"]').click();
    cy.get('select[aria-label="Merge into… Night"]').select('Morning');
    cy.contains('button', /^Merge$/).click();
    names(['Morning']);
    days().eq(0).should('contain.text', 'The Salt Door');
    // A new day goes where it is asked for, with the cursor in its name (4.122).
    cy.get('button[aria-label="New day above Morning"]').click();
    cy.focused().type('Dawn{enter}');
    cy.get('button[aria-label="New day below Dawn"]').click();
    cy.focused().type('Sunrise{enter}');
    names(['Dawn', 'Sunrise', 'Morning']);
    cy.screenshot('corkboard-days-add', {capture: 'viewport'});
    cy.get('button[aria-label="Remove Dawn"]').click();
    cy.get('button[aria-label="Remove Sunrise"]').click();
    cy.get('button[aria-label="Remove Morning"]').click();
    days().should('not.exist');
    cy.get('section[aria-label="Not on a day"]').should('contain.text', 'The Salt Door');
  });
});
