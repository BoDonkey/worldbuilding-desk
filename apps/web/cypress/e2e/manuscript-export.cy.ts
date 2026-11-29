/** Manuscript format DOCX export (slice 4.101). Kept out of post-merge-smoke, which is already long. */

function openScenesDrawer(): void {
  cy.contains('button', /^Scenes$/).first().click();
}

describe('Manuscript format export (4.101)', () => {
  beforeEach(() => {
    cy.viewport(1400, 1000);
    cy.visit('/');
    cy.seedSmokeProjectData();
    cy.reload();
    cy.contains('strong', 'Cypress Smoke Project').should('be.visible');
  });

  it('exports docx in manuscript format with a title page and header (4.101)', () => {
    cy.visit('/workspace');
    openScenesDrawer();

    cy.window().then((win) => {
      cy.stub(win.URL, 'createObjectURL')
        .callsFake((blob: Blob) => {
          (win as any).__lastDocxBlob = blob;
          return 'blob:cypress-docx-export';
        })
        .as('createObjectURL');
    });

    cy.contains('button', 'Export DOCX').click({force: true});
    cy.contains('[role="dialog"] h3', 'Export scenes as DOCX')
      .closest('[role="dialog"]')
      .within(() => {
        cy.contains('label', 'Paragraphs').should('be.visible');
        cy.contains('label', 'Manuscript format').find('input').check();
        // Manuscript format sets its own paragraph layout.
        cy.contains('label', 'Paragraphs').should('not.exist');
        cy.contains('label', 'Author name').click();
        cy.focused().type('Ada Voss');
        cy.contains('label', 'Contact').click();
        cy.focused().type('12 Harbor Lane{enter}ada@example.com');
        cy.contains('label', 'Short title').click();
        cy.focused().type('Smoke');
        cy.contains('label', 'Font').click();
        cy.focused().select('Courier New');
        cy.contains('button', 'Export').click();
      });

    cy.contains('[role="status"]', 'Exported 3 scene(s) to DOCX in manuscript format.').should('be.visible');

    cy.window().then(async (win) => {
      const docxBlob = (win as any).__lastDocxBlob as Blob;
      const zipText = new TextDecoder().decode(new Uint8Array(await docxBlob.arrayBuffer()));
      expect(zipText).to.contain('word/header1.xml');
      expect(zipText).to.contain('Voss / SMOKE / </w:t>');
      expect(zipText).to.contain('w:ascii="Courier New"');
      expect(zipText).to.contain('<w:t xml:space="preserve">12 Harbor Lane</w:t>');
      expect(zipText).to.match(/<w:t xml:space="preserve">about [0-9,]+ words<\/w:t>/);
      expect(zipText).to.contain('<w:t xml:space="preserve">by Ada Voss</w:t>');
      expect(zipText).not.to.contain('1. Alpha Scene');
    });

    // The settings are remembered for the next export.
    cy.contains('button', 'Export DOCX').click({force: true});
    cy.contains('[role="dialog"] h3', 'Export scenes as DOCX')
      .closest('[role="dialog"]')
      .within(() => {
        cy.contains('label', 'Manuscript format').find('input').should('be.checked');
        cy.get('input[autocomplete="name"]').should('have.value', 'Ada Voss');
      });
  });
});
