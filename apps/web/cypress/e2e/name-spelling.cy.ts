import {DB_NAME, DB_VERSION} from '../../src/services/storage/db';

function seedCharacters(names: Record<string, string>): Cypress.Chainable<void> {
  return cy.window().then(
    (win) =>
      new Cypress.Promise<void>((resolve, reject) => {
        const openRequest = win.indexedDB.open(DB_NAME, DB_VERSION);
        openRequest.onerror = () => reject(openRequest.error);
        openRequest.onsuccess = () => {
          const db = openRequest.result;
          const tx = db.transaction(['entityCategories', 'entities'], 'readwrite');
          tx.objectStore('entityCategories').put({
            id: 'characters',
            projectId: 'cypress-project-1',
            kind: 'character',
            name: 'Characters',
            slug: 'characters',
            fieldSchema: [],
            createdAt: 1
          });
          Object.entries(names).forEach(([id, name]) => {
            tx.objectStore('entities').put({
              id,
              projectId: 'cypress-project-1',
              categoryId: 'characters',
              name,
              fields: {},
              links: [],
              createdAt: 1,
              updatedAt: 1
            });
          });
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => {
            db.close();
            reject(tx.error);
          };
        };
      })
  );
}

const PROSE = 'Kaelan crossed the harbor. Then Kaelan slept in Kaelan’s boat.';

function reviewScene(text: string) {
  cy.visit('/workspace');
  cy.contains('Cypress Smoke Project · Alpha Scene').should('be.visible');
  cy.get('button[aria-label^="Open review drawer"]').click();
  cy.get('.tiptap-editor').click().type(`{selectall}${text}`, {delay: 0});
  cy.contains('button', 'Run project review').click();
  cy.contains('Project review found').should('be.visible');
}

describe('Names that look misspelled (4.126)', () => {
  beforeEach(() => {
    cy.viewport(1400, 1000);
    cy.visit('/');
    cy.seedSmokeProjectData();
  });

  it('corrects every use in the scene, and Undo puts them back', () => {
    seedCharacters({'entity-kaelen': 'Kaelen Voss'});
    reviewScene(PROSE);
    cy.contains('.tiptap-editor [data-consistency-id]', 'Kaelan').first().click();
    cy.get('[role="dialog"], [class*="opover"]').contains('Did you mean Kaelen?').should('be.visible');
    cy.get('[class*="opover"]').contains('button', 'Change to Kaelen').click();

    cy.get('.tiptap-editor').should('contain.text', PROSE.replace(/Kaelan/g, 'Kaelen'));
    cy.contains('[role="status"]', 'in this scene (3 places)').should('be.visible');
    cy.contains('Did you mean Kaelen?').should('not.exist');

    cy.get('.tiptap-editor').type(Cypress.platform === 'darwin' ? '{cmd}z' : '{ctrl}z');
    cy.get('.tiptap-editor').should('contain.text', PROSE);
  });

  it('keeps the spelling as an alias', () => {
    seedCharacters({'entity-kaelen': 'Kaelen Voss'});
    reviewScene(PROSE);
    cy.contains('[class*="consistencyItemTitle"]', /^Kaelan$/)
      .closest('li')
      .contains('button', 'Keep as an alias of Kaelen Voss')
      .click();
    cy.contains('[role="status"]', 'Connected "Kaelan" as an alias').should('be.visible');
    cy.contains('.tiptap-editor [data-lore-id="entity-kaelen"]', 'Kaelan').should('exist');
    cy.contains('.tiptap-editor [data-consistency-id]', 'Kaelan').should('not.exist');
  });

  it('remembers a different name', () => {
    seedCharacters({'entity-kaelen': 'Kaelen Voss'});
    reviewScene(PROSE);
    cy.contains('.tiptap-editor [data-consistency-id]', 'Kaelan').first().click();
    cy.get('[class*="opover"]').contains('button', 'Always ignore').click();
    cy.contains('will be ignored for this project').should('be.visible');
    cy.contains('button', 'Run project review').click();
    cy.contains('button', 'Run project review').should('be.enabled');
    cy.contains('.tiptap-editor [data-consistency-id]', 'Kaelan').should('not.exist');
  });

  it('lists records spelled almost the same, until they are kept separate', () => {
    seedCharacters({'entity-kaelen': 'Kaelen', 'entity-kaelan': 'Kaelan', 'entity-mira': 'Mira'});
    cy.visit('/world-bible');
    cy.contains('button', 'Review').click();
    cy.contains('Spelled almost like Kaelen').closest('li').contains('button', 'Open review').click();
    cy.contains('Names are spelled almost the same').should('be.visible');
    cy.contains('button', 'No, keep separate').click();
    cy.contains('Names are spelled almost the same').should('not.exist');

    cy.visit('/world-bible');
    cy.contains('button', 'Review').click();
    cy.contains('h2', 'World Bible records to review').should('be.visible');
    cy.contains('Spelled almost like').should('not.exist');
  });
});
