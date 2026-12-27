describe('Empty writing areas (4.123)', () => {
  beforeEach(() => {
    cy.viewport(1920, 1000);
    cy.visit('/');
    cy.seedSmokeProjectData();
    cy.reload();
    cy.contains('strong', 'Cypress Smoke Project').should('be.visible');
  });

  /** The page reaches the bottom of the area that scrolls it, and nothing scrolls while it is empty. */
  const fills = (area: string) => cy.get(area).should((areas) => {
    const scroller = areas[0]!;
    const page = scroller.querySelector('.tiptap-editor')!.getBoundingClientRect();
    const box = scroller.getBoundingClientRect();
    expect(box.bottom - page.bottom, 'space below the page').to.be.within(0, 12);
    expect(page.left - box.left, 'left edge').to.be.at.least(0);
    expect(box.right - page.right, 'right edge').to.be.at.least(0);
    expect(scroller.scrollHeight - scroller.clientHeight, 'needless scrolling').to.be.at.most(1);
  });
  const dialog = '[role="dialog"] [aria-label="Project scratchpad"]';
  const scene = '[data-wbd-scroll-key="workspace-editor"]';
  const longText = Array.from({length: 60}, (_, index) => `Line ${index + 1}`).join('{enter}');

  it('fills the workspace with an empty scene, keeps it centered, and still grows', () => {
    cy.visit('/workspace');
    cy.contains('button', /^Scenes$/).click();
    cy.contains('button', '+ New Scene').click();
    cy.get(`${scene} .ProseMirror`).should('have.text', '');
    fills(scene);
    cy.get(scene).then((areas) => {
      const box = areas[0]!.getBoundingClientRect();
      const page = areas[0]!.querySelector('.tiptap-editor')!.getBoundingClientRect();
      expect(page.width).to.be.within(760, 820);
      expect(page.left - box.left).to.be.closeTo(box.right - page.right, 16);
    });
    cy.screenshot('empty-scene', {capture: 'viewport'});
    // A click low on the page starts writing.
    cy.get(`${scene} .ProseMirror`).click('bottom').type(longText, {delay: 0});
    cy.get(scene).should((areas) => expect(areas[0]!.scrollHeight).to.be.greaterThan(areas[0]!.clientHeight));
    cy.get(`${scene} .ProseMirror`).should((page) => {
      expect(page.find('p').last()[0]!.getBoundingClientRect().bottom).to.be.at.most(page[0]!.getBoundingClientRect().bottom);
    });
  });

  it('fills both scratchpad windows and the drawer', () => {
    cy.visit('/corkboard');
    cy.contains('button', /^Scratchpad$/).click();
    fills(dialog);
    cy.screenshot('empty-scratchpad', {capture: 'viewport'});
    cy.viewport(390, 844);
    fills(dialog);
    cy.screenshot('empty-scratchpad-phone', {capture: 'viewport'});
    cy.viewport(1920, 1000);

    cy.visit('/workspace');
    cy.contains('button', /^Scratchpad$/).first().click();
    fills(dialog);
    cy.screenshot('empty-scratchpad-workspace', {capture: 'viewport'});
    cy.contains('button', 'Open in Context Drawer').click();
    cy.get('[role="dialog"]').should('not.exist');
    cy.get('[aria-label="Project scratchpad"]').should((areas) => {
      const shell = areas[0]!.getBoundingClientRect();
      const page = areas[0]!.querySelector('.tiptap-editor')!.getBoundingClientRect();
      expect(shell.bottom - page.bottom).to.be.within(0, 12);
    });
    cy.screenshot('empty-scratchpad-drawer', {capture: 'viewport'});

    cy.contains('button', /^Scratchpad$/).first().click();
    // Two editors now show the same note; what is typed in one appears in the other.
    cy.get(`${dialog} .ProseMirror`).click().type(longText, {delay: 10});
    cy.get('[aria-label="Project scratchpad"] .ProseMirror').should((pages) => {
      expect(pages).to.have.length(2);
      expect([...pages].map((page) => page.querySelectorAll('p').length)).to.deep.equal([60, 60]);
      expect(pages[0]!.textContent).to.equal(pages[1]!.textContent);
    });
    cy.get(dialog).should((areas) => expect(areas[0]!.scrollHeight).to.be.greaterThan(areas[0]!.clientHeight));
    cy.contains('[role="dialog"] button', 'Done').should('be.visible');
  });
});
