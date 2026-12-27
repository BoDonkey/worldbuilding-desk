import {DB_NAME, DB_VERSION} from '../../src/services/storage/db';

function setSeededProjectMode(mode: 'litrpg' | 'general'): Cypress.Chainable<void> {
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
              projectMode: mode,
              featureToggles: {
                enableGameSystems: mode === 'litrpg',
                enableRuntimeModifiers: mode === 'litrpg',
                enableSettlementAndZoneSystems: mode === 'litrpg',
                enableRuleAuthoring: mode === 'litrpg'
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

function setSeededProjectToGeneralFiction(): Cypress.Chainable<void> {
  return setSeededProjectMode('general');
}

function seedWorldBibleCharacterWithToolsProfile(params: {
  entityId: string;
  characterId: string;
  name: string;
  alias?: string;
}): Cypress.Chainable<void> {
  return cy.window().then(
    (win) =>
      new Cypress.Promise<void>((resolve, reject) => {
        const now = Date.now();
        const openRequest = win.indexedDB.open(DB_NAME, DB_VERSION);
        openRequest.onerror = () => reject(openRequest.error);
        openRequest.onsuccess = () => {
          const db = openRequest.result;
          const stores = ['entityCategories', 'entities', 'characters', 'consistency_aliases'];
          const tx = db.transaction(stores, 'readwrite');
          tx.objectStore('entityCategories').put({
            id: 'characters',
            projectId: 'cypress-project-1',
            kind: 'character',
            name: 'Characters',
            slug: 'characters',
            fieldSchema: [
              {key: 'description', label: 'Description', type: 'textarea', required: true},
              {key: 'age', label: 'Age', type: 'text'},
              {key: 'role', label: 'Role', type: 'text'},
              {key: 'notes', label: 'Notes', type: 'textarea'}
            ],
            createdAt: now
          });
          tx.objectStore('entities').put({
            id: params.entityId,
            projectId: 'cypress-project-1',
            categoryId: 'characters',
            name: params.name,
            fields: {description: '<p>Seeded canon character.</p>'},
            needsCompletion: false,
            links: [],
            createdAt: now,
            updatedAt: now
          });
          tx.objectStore('characters').put({
            id: params.characterId,
            projectId: 'cypress-project-1',
            name: params.name,
            description: 'Seeded tools profile.',
            fields: {},
            createdAt: now,
            updatedAt: now
          });
          if (params.alias) {
            tx.objectStore('consistency_aliases').put({
              id: `alias-${params.entityId}`,
              projectId: 'cypress-project-1',
              targetId: params.entityId,
              targetType: 'entity',
              entityId: params.entityId,
              alias: params.alias,
              createdAt: now,
              updatedAt: now
            });
          }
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

function seedCanonConflict(): Cypress.Chainable<void> {
  return cy.window().then(
    (win) =>
      new Cypress.Promise<void>((resolve, reject) => {
        const now = Date.now();
        const openRequest = win.indexedDB.open(DB_NAME, DB_VERSION);
        openRequest.onerror = () => reject(openRequest.error);
        openRequest.onsuccess = () => {
          const db = openRequest.result;
          const tx = db.transaction(
            ['entityCategories', 'entities', 'characters', 'canonical_facts', 'writingDocuments'],
            'readwrite'
          );
          tx.objectStore('entityCategories').put({
            id: 'characters',
            projectId: 'cypress-project-1',
            kind: 'character',
            name: 'Characters',
            slug: 'characters',
            fieldSchema: [],
            createdAt: now
          });
          tx.objectStore('entities').put({
            id: 'entity-sera',
            projectId: 'cypress-project-1',
            categoryId: 'characters',
            name: 'Sera Kestrel',
            fields: {description: '<p>A delver.</p>'},
            links: [],
            createdAt: now,
            updatedAt: now
          });
          tx.objectStore('characters').put({
            id: 'character-tam-tools-only',
            projectId: 'cypress-project-1',
            name: 'Tam',
            description: 'A secondary Character Tools profile without World Bible canon.',
            fields: {},
            createdAt: now,
            updatedAt: now
          });
          tx.objectStore('canonical_facts').put({
            id: 'fact-sera-eyes',
            projectId: 'cypress-project-1',
            targetType: 'entity',
            targetId: 'entity-sera',
            targetName: 'Sera Kestrel',
            sourceLoreDocumentTitle: 'Sera dossier',
            factType: 'appearance',
            value: 'gray eyes',
            acceptedAt: now,
            updatedAt: now
          });
          tx.objectStore('writingDocuments').put({
            id: 'scene-alpha',
            projectId: 'cypress-project-1',
            title: 'Alpha Scene',
            content:
              '<p>Sera Kestrel walked home beside Tam.</p>' +
              '<p>"You look like Ma tonight," Tam said. "It\'s the eyes. Her same green."</p>',
            createdAt: now,
            updatedAt: now
          });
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

function seedCharacterIdentityResolutionFixture(): Cypress.Chainable<void> {
  return cy.window().then(
    (win) =>
      new Cypress.Promise<void>((resolve, reject) => {
        const now = Date.now();
        const openRequest = win.indexedDB.open(DB_NAME, DB_VERSION);
        openRequest.onerror = () => reject(openRequest.error);
        openRequest.onsuccess = () => {
          const db = openRequest.result;
          const tx = db.transaction(
            [
              'entityCategories',
              'entities',
              'characters',
              'character_sheets',
              'character_identity_reports'
            ],
            'readwrite'
          );
          tx.objectStore('entityCategories').put({
            id: 'characters',
            projectId: 'cypress-project-1',
            kind: 'character',
            name: 'Characters',
            slug: 'characters',
            fieldSchema: [],
            createdAt: now
          });
          tx.objectStore('entities').put({
            id: 'entity-tamara',
            projectId: 'cypress-project-1',
            categoryId: 'characters',
            name: 'Tamara Vale',
            fields: {},
            links: [],
            createdAt: now,
            updatedAt: now
          });
          ['Tam', 'Nia'].forEach((name) => {
            tx.objectStore('characters').put({
              id: `character-${name.toLowerCase()}`,
              projectId: 'cypress-project-1',
              name,
              description: `${name} legacy notes`,
              fields: {},
              createdAt: now,
              updatedAt: now
            });
          });
          tx.objectStore('character_sheets').put({
            id: 'sheet-orin',
            projectId: 'cypress-project-1',
            name: 'Orin',
            level: 2,
            experience: 20,
            stats: [],
            resources: [],
            inventory: [],
            notes: 'Orin sheet notes',
            createdAt: now,
            updatedAt: now
          });
          tx.objectStore('character_identity_reports').put({
            id: 'cypress-project-1:character-identity:v1',
            projectId: 'cypress-project-1',
            schemaVersion: 1,
            generatedAt: now,
            categoryCounts: {character: 1, general: 0},
            sourceCounts: {characterEntities: 1, characters: 2, sheets: 1},
            classifiedRecordCount: 4,
            countsByClassification: {
              'already-linked': 0,
              'unambiguous-same-identity': 0,
              'tools-only-orphan': 2,
              'world-bible-only': 1,
              'ambiguous-collision': 0,
              'sheet-only': 1
            },
            records: [
              {
                recordType: 'entity', recordId: 'entity-tamara', name: 'Tamara Vale',
                classification: 'world-bible-only', entityId: 'entity-tamara', reason: 'Canon only.'
              },
              ...['Tam', 'Nia'].map((name) => ({
                recordType: 'character',
                recordId: `character-${name.toLowerCase()}`,
                name,
                classification: 'tools-only-orphan',
                reason: 'No canonical character link.'
              })),
              {
                recordType: 'sheet', recordId: 'sheet-orin', name: 'Orin',
                classification: 'sheet-only', reason: 'No canonical character link.'
              }
            ]
          });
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

describe('Lore and review matching', () => {
  beforeEach(() => {
    cy.viewport(1400, 1000);
    cy.visit('/');
    cy.seedSmokeProjectData();
    setSeededProjectToGeneralFiction();
    cy.reload();
    cy.contains('strong', 'Cypress Smoke Project').should('be.visible');
  });

  it('resolves legacy character identities from the World Bible review queue', () => {
    seedCharacterIdentityResolutionFixture();
    cy.visit('/world-bible');

    cy.contains('button', 'Review').click();
    cy.contains('h2', 'Needs canon link').should('be.visible');
    cy.contains('strong', /^Tam$/).closest('li').within(() => {
      cy.get('select').select('entity-tamara');
      cy.contains('button', 'Link existing').click();
    });
    cy.contains('[role="status"]', 'Linked "Tam"').should('be.visible');
    cy.contains('strong', /^Tam$/).should('not.exist');

    cy.contains('strong', /^Orin$/).closest('li').within(() => {
      cy.contains('button', 'Create canon record').should('be.enabled').click();
    });
    // Earlier toasts may still be showing; find this action's message rather than the first.
    cy.contains('[role="status"]', 'Created World Bible canon for "Orin"').should('be.visible');
    cy.contains('h2', 'Needs canon link')
      .closest('section')
      .within(() => {
        cy.contains('strong', /^Orin$/).should('not.exist');
      });
    cy.contains('h2', 'World Bible records to review')
      .closest('section')
      .should('contain.text', 'Orin');

    cy.contains('strong', /^Nia$/).closest('li').within(() => {
      cy.contains('button', 'Keep separate').click();
    });
    cy.contains('[role="status"]', 'Kept "Nia" as an unresolved legacy record').should(
      'be.visible'
    );
    cy.contains('strong', /^Nia$/).should('not.exist');

    cy.reload();
    cy.contains('button', 'Review').click();
    cy.contains('h2', 'Needs canon link').should('be.visible');
    cy.contains('strong', /^Nia$/).should('not.exist');

    cy.window().then(
      (win) =>
        new Cypress.Promise<void>((resolve, reject) => {
          const openRequest = win.indexedDB.open(DB_NAME, DB_VERSION);
          openRequest.onerror = () => reject(openRequest.error);
          openRequest.onsuccess = () => {
            const db = openRequest.result;
            const tx = db.transaction(
              ['characters', 'character_sheets', 'entities', 'actor_resolutions'],
              'readonly'
            );
            const tamRequest = tx.objectStore('characters').get('character-tam');
            const orinSheetRequest = tx.objectStore('character_sheets').get('sheet-orin');
            const entityRequest = tx.objectStore('entities').getAll();
            const actorRequest = tx.objectStore('actor_resolutions').getAll();
            tx.oncomplete = () => {
              expect(tamRequest.result.entityId).to.equal('entity-tamara');
              const orinEntity = entityRequest.result.find(
                (entity: {name: string}) => entity.name === 'Orin'
              );
              expect(orinEntity).to.exist;
              expect(orinSheetRequest.result.characterEntityId).to.equal(orinEntity.id);
              expect(
                actorRequest.result.some(
                  (resolution: {legacyActorId: string; entityId: string}) =>
                    resolution.legacyActorId === 'sheet-orin' &&
                    resolution.entityId === orinEntity.id
                )
              ).to.equal(true);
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
  });

  it('highlights known lore and does not review incomplete known-name prefixes', () => {
    cy.visit('/workspace');
    cy.contains('h1', 'Writing Workspace').should('be.visible');
    cy.contains('Cypress Smoke Project · Alpha Scene').should('be.visible');

    cy.get('.tiptap-editor')
      .click()
      .type('{selectall}The Ember Archive stands.{enter}The Ember Archiv stands.', {
        delay: 0
      });

    cy.contains('button', 'Save now').click();
    cy.contains('[role="status"]', 'Scene saved.').should('be.visible');

    cy.get('.tiptap-editor [data-lore-id="entity-ember-archive"]')
      .should('contain.text', 'Ember Archive');
    cy.contains('.tiptap-editor [data-consistency-id]', 'Ember Archiv')
      .should('not.exist');
    cy.contains('Commit blocked by consistency check').should('not.exist');
  });

  it('highlights the other number of non-character record names', () => {
    cy.visit('/workspace');
    cy.contains('h1', 'Writing Workspace').should('be.visible');
    cy.get('.tiptap-editor')
      .click()
      .type('{selectall}Both Ember Archives burned. The Iron Swords rusted.', {delay: 0});

    cy.contains('.tiptap-editor [data-lore-id="entity-ember-archive"]', 'Ember Archives')
      .should('exist');
    cy.contains('.tiptap-editor [data-lore-id="entity-sword-1"]', 'Iron Swords')
      .should('exist');
  });

  it('opens a highlighted canon record at its World Bible editing surface', () => {
    cy.visit('/workspace');
    cy.contains('h1', 'Writing Workspace').should('be.visible');
    cy.get('.tiptap-editor')
      .click()
      .type('{selectall}The Ember Archive stands.', {delay: 0});

    cy.contains('.tiptap-editor [data-lore-id="entity-ember-archive"]', 'Ember Archive')
      .click();
    cy.contains('button', 'Open Lore Inspector').click();
    cy.contains('button', 'Edit in World Bible').click();

    cy.location('pathname').should('eq', '/world-bible');
  });

  it('reviews the text on screen, not the last save (4.124)', () => {
    cy.visit('/workspace');
    cy.contains('Cypress Smoke Project · Alpha Scene').should('be.visible');
    cy.get('button[aria-label^="Open review drawer"]').click();
    cy.contains('button', 'Run project review').should('be.visible');
    // Typed and reviewed at once, before the autosave.
    cy.get('.tiptap-editor').click().type('{selectall}Kaelor crossed the harbor. Then Kaelor slept.', {delay: 0});
    cy.contains('button', 'Run project review').click();
    cy.contains(/Project review found|Consistency review complete/).should('contain.text', 'Project review found');
    // Once saved, the same text is not called changed.
    cy.contains(/^Saved at/, {timeout: 10000}).should('be.visible');
    cy.contains('[class*="consistencyItemTitle"]', /^Kaelor$/).should('be.visible');
    cy.contains('Scene changed since review').should('not.exist');
  });

  it('highlights manual review results in the active editor scene', () => {
    cy.visit('/workspace');
    cy.contains('h1', 'Writing Workspace').should('be.visible');
    cy.contains('Cypress Smoke Project · Alpha Scene').should('be.visible');

    cy.get('.tiptap-editor')
      .click()
      .type(
        '{selectall}Kaelor crossed the Glass Harbor before dawn.{enter}At the edge of Glass Harbor, Kaelor found the Ember Archive.',
        {delay: 0}
      );

    cy.wait(1000);
    cy.get('button[aria-label^="Open review drawer"]').click();
    cy.contains('button', 'Run project review').click();

    cy.contains('Project review found').should('be.visible');
    cy.contains('.tiptap-editor [data-consistency-id]', 'Kaelor')
      .should('be.visible');
  });

  it('highlights, distinguishes, and dismisses canon conflicts without capture actions', () => {
    seedCanonConflict();
    setSeededProjectMode('litrpg');
    cy.reload();
    cy.visit('/workspace');
    cy.get('.tiptap-editor').click().type('{end} ', {delay: 0});
    cy.contains('.tiptap-editor [data-lore-id]', 'Tam').should('not.exist');
    cy.get('button[aria-label^="Open review drawer"]').click();
    cy.contains('button', 'Run project review').click();

    cy.contains('Project review found').should('be.visible');
    cy.contains('li', 'Canon conflict').as('conflictRow');
    cy.get('@conflictRow').should('have.attr', 'class').and('include', 'consistencyListItemConflict');
    cy.get('@conflictRow').within(() => {
      cy.contains('Needs attention').should('be.visible');
      cy.contains('button', 'Open Sera Kestrel').should('be.visible');
      cy.contains('button', 'Create character').should('not.exist');
      cy.contains('button', 'Create record').should('not.exist');
      cy.contains('button', 'Show context').click();
    });

    cy.contains('Cypress Smoke Project · Alpha Scene').should('be.visible');
    cy.contains('.tiptap-editor [data-consistency-id]', 'same green')
      .should('have.class', 'consistency-highlight-conflict')
      .click();

    cy.contains('li', 'Canon conflict').within(() => {
      cy.contains('button', 'Dismiss').click();
    });

    cy.contains('li', 'Canon conflict').should('not.exist');
    cy.contains('.tiptap-editor [data-consistency-id]', 'same green').should('not.exist');

    cy.contains('button', /^Scenes$/).first().click();
    cy.contains('Beta Scene').click();
    cy.contains('Alpha Scene').click();
    cy.contains('.tiptap-editor [data-consistency-id]', 'same green').should('not.exist');
    cy.contains('li', 'Canon conflict').should('not.exist');

    cy.contains('button', 'Run project review').click();
    cy.contains('li', 'Canon conflict').should('be.visible');
  });

  it('keeps remaining review candidates after creating one reviewed record', () => {
    cy.visit('/workspace');
    cy.contains('h1', 'Writing Workspace').should('be.visible');
    cy.contains('Cypress Smoke Project · Alpha Scene').should('be.visible');

    cy.get('.tiptap-editor')
      .click()
      .type(
        '{selectall}Kaelor crossed the Glass Harbor before dawn.{enter}At the edge of Glass Harbor, Kaelor found the Ember Archive.',
        {delay: 0}
      );

    cy.wait(1000);
    cy.get('button[aria-label^="Open review drawer"]').click();
    cy.contains('button', 'Run project review').click();
    cy.contains('Project review found').should('be.visible');

    cy.contains('.tiptap-editor [data-consistency-id]', 'Kaelor')
      .click();
    cy.contains('button', /Add Character|Add to World|Create character|Create record/).click();
    cy.contains('[role="status"]', 'Kaelor').should('be.visible');

    cy.contains('.tiptap-editor [data-consistency-id]', 'Kaelor')
      .should('not.exist');
    cy.contains('.tiptap-editor [data-lore-id]', 'Kaelor')
      .should('be.visible');
    cy.contains('.tiptap-editor [data-consistency-id]', 'Glass Harbor')
      .should('not.exist');
    cy.get('button[aria-label^="Open review drawer"]')
      .should('contain.text', '1 review later');
    cy.contains('li', 'Glass Harbor').within(() => {
      cy.contains('Review later').should('be.visible');
    });
  });

  it('keeps idle review as later-review badge state without inline underline noise', () => {
    cy.visit('/workspace');
    cy.contains('h1', 'Writing Workspace').should('be.visible');
    cy.contains('Cypress Smoke Project · Alpha Scene').should('be.visible');

    cy.get('.tiptap-editor')
      .click()
      .type('{selectall}Kael hated the dungeon.{enter}All he wanted was a muffin.', {
        delay: 0
      });

    cy.wait(3200);

    cy.contains('.tiptap-editor [data-consistency-id]', 'Kael').should('not.exist');
    cy.get('button[aria-label^="Open review drawer"]')
      .should('contain.text', '1 review later');
    cy.get('.unknownPanel').should('not.exist');

    cy.get('button[aria-label^="Open review drawer"]').click();
    cy.contains('Review issues').should('be.visible');
    cy.contains('Review later').should('be.visible');
    cy.contains('button', 'Alpha Scene').should('be.visible');
  });

  it('opens passive review context from the drawer without requiring manual selection', () => {
    cy.visit('/workspace');
    cy.contains('h1', 'Writing Workspace').should('be.visible');
    cy.contains('Cypress Smoke Project · Alpha Scene').should('be.visible');

    cy.get('.tiptap-editor')
      .click()
      .type('{selectall}Kael hated the dungeon.{enter}All he wanted was a muffin.', {
        delay: 0
      });

    cy.wait(3200);

    cy.contains('.tiptap-editor [data-consistency-id]', 'Kael').should('not.exist');
    cy.get('button[aria-label^="Open review drawer"]').click();
    cy.contains('Review issues').should('be.visible');

    cy.contains('li', 'Kael').within(() => {
      cy.contains('button', 'Show context').click();
    });

    cy.contains('.tiptap-editor .review-focus-flash', 'Kael').should('be.visible');
    cy.contains('li', 'Kael').within(() => {
      cy.contains('button', 'Create character').should('be.visible');
      cy.contains('button', 'Ignore').should('be.visible');
      cy.contains('button', 'Always ignore').should('be.visible');
      cy.contains('label', 'Canonical name').find('input').should('have.value', 'Kael');
    });
  });

  it('adds imported scene review candidates while the review drawer stays open', () => {
    cy.visit('/workspace');
    cy.contains('h1', 'Writing Workspace').should('be.visible');
    cy.contains('Cypress Smoke Project · Alpha Scene').should('be.visible');

    cy.get('.tiptap-editor')
      .click()
      .type('{selectall}Kael hated the dungeon.{enter}All he wanted was a muffin.', {
        delay: 0
      });

    cy.wait(3200);
    cy.get('button[aria-label^="Open review drawer"]').click();
    cy.contains('Review issues').should('be.visible');
    cy.contains('li', 'Kael').should('be.visible');

    cy.get('input[type="file"]').selectFile(
      {
        contents: Cypress.Buffer.from(
          'Kaelor crossed the Glass Harbor before dawn. Kaelor checked the seal.'
        ),
        fileName: 'second-scene.txt',
        mimeType: 'text/plain',
        lastModified: Date.now()
      },
      {force: true}
    );

    cy.contains('[role="status"]', 'Imported 1 document(s).').should('be.visible');
    cy.contains('Cypress Smoke Project · second-scene').should('be.visible');
    cy.contains('li', 'Kael').should('be.visible');
    cy.contains('li', 'Kaelor').should('be.visible');
    cy.contains('li', 'second-scene').should('be.visible');

    cy.contains('[class*="consistencyItemTitle"]', /^Kaelor$/)
      .parents('li')
      .first()
      .within(() => {
      cy.contains('button', 'second-scene').click();
    });
    cy.contains('.tiptap-editor .review-focus-flash', 'Kaelor').should('be.visible');
    cy.get('[class*="consistencyList"]').first().find('li').first()
      .should('contain.text', 'Kaelor');

    cy.contains('[class*="consistencyItemTitle"]', /^Kael$/)
      .parents('li')
      .first()
      .within(() => {
      cy.contains('button', 'Alpha Scene').click();
    });
    cy.contains('.tiptap-editor .review-focus-flash', 'Kael').should('be.visible');
    cy.get('[class*="consistencyList"]').first().find('li').first()
      .should('contain.text', 'Kael');
    cy.contains('[class*="consistencyItemTitle"]', /^Kael$/).should('be.visible');
    cy.contains('[class*="consistencyItemTitle"]', /^Kaelor$/).should('be.visible');

    cy.get('input[type="file"]').selectFile(
      {
        contents: Cypress.Buffer.from(
          'Miralin crossed the Silent Gate before dawn. Miralin checked the seal.'
        ),
        fileName: 'third-scene.txt',
        mimeType: 'text/plain',
        lastModified: Date.now()
      },
      {force: true}
    );

    cy.contains('[role="status"]', 'Imported 1 document(s).').should('be.visible');
    cy.contains('Cypress Smoke Project · third-scene').should('be.visible');
    cy.contains('[class*="consistencyItemTitle"]', /^Miralin$/).should('be.visible');
    cy.contains('[class*="consistencyItemTitle"]', /^Kael$/).should('exist');
    cy.contains('[class*="consistencyItemTitle"]', /^Kaelor$/).should('exist');

    cy.contains('[class*="consistencyItemTitle"]', /^Kael$/)
      .scrollIntoView()
      .parents('li')
      .first()
      .within(() => {
        cy.contains('button', 'Alpha Scene').click();
      });
    cy.contains('.tiptap-editor .review-focus-flash', 'Kael').should('be.visible');
    cy.get('[class*="consistencyList"]').first().find('li').first()
      .should('contain.text', 'Kael');
    cy.contains('[class*="consistencyItemTitle"]', /^Kael$/).should('be.visible');
    cy.contains('[class*="consistencyItemTitle"]', /^Kaelor$/).should('exist');
    cy.contains('[class*="consistencyItemTitle"]', /^Miralin$/).should('exist');
  });

  it('creates World Bible character canon from workspace review and preserves aliases after rename', () => {
    cy.visit('/workspace');
    cy.contains('h1', 'Writing Workspace').should('be.visible');
    cy.contains('Cypress Smoke Project · Alpha Scene').should('be.visible');

    cy.get('.tiptap-editor')
      .click()
      .type(
        '{selectall}"Garcia, get your head in the game!" Blatnor shouted.{enter}Garcia checked the seal.',
        {delay: 0}
      );

    cy.wait(1000);
    cy.get('button[aria-label^="Open review drawer"]').click();
    cy.contains('button', 'Run project review').click();
    cy.contains('Project review found').should('be.visible');
    cy.contains('.tiptap-editor [data-consistency-id]', 'Garcia').click();
    cy.get('select[aria-label="World Bible type"]').select('Create a new type…');
    cy.get('input[aria-label="New World Bible type name"]').type('Factions');
    cy.contains('button', 'Add type').click();
    cy.contains('[role="status"]', 'Factions is ready. The review candidate is still open.')
      .should('be.visible');
    cy.contains('[class*="consistencyItemTitle"]', /^Garcia$/)
      .parents('li')
      .first()
      .within(() => {
        cy.contains('button', 'Show context').click();
      });
    cy.get('select[aria-label="World Bible type"]')
      .find('option:selected')
      .should('have.text', 'Factions');
    cy.get('select[aria-label="World Bible type"]').select('Characters');
    cy.contains('button', 'Create character').click();
    cy.contains('[role="status"]', 'Garcia').should('be.visible');
    cy.location('pathname').should('eq', '/workspace');
    cy.contains('.tiptap-editor [data-consistency-id]', 'Garcia').should('not.exist');
    cy.contains('.tiptap-editor [data-lore-id]', 'Garcia').should('be.visible');

    cy.contains('button', 'Save now').click();
    cy.contains('[role="status"]', /Scene (saved|already saved)\./).should('be.visible');

    cy.visit('/world-bible');
    cy.contains('h1', 'World Bible').should('be.visible');
    cy.contains('button', 'Characters').click();
    cy.contains('[class*="entityName"]', /^Garcia$/)
      .parents('li')
      .first()
      .within(() => {
        cy.contains('button', 'Edit').click();
      });
    cy.get('form').within(() => {
      cy.contains('label', 'Name').find('input').clear().type('Garcia de Terra');
      cy.contains('Saving this rename will keep').should('contain.text', 'Garcia');
      cy.contains('button', 'Save Canon Changes').click();
    });
    cy.contains('[role="status"]', 'Entry updated.').should('be.visible');
    cy.contains('li', 'Garcia de Terra').should('be.visible');

    cy.visit('/workspace');
    cy.contains('Cypress Smoke Project · Alpha Scene').should('be.visible');
    cy.contains('.tiptap-editor [data-lore-id]', 'Garcia').should('be.visible');
    cy.contains('.tiptap-editor [data-consistency-id]', 'Garcia').should('not.exist');
  });

  it('links a workspace unknown alias to World Bible character canon without duplicate tools targets', () => {
    seedWorldBibleCharacterWithToolsProfile({
      entityId: 'entity-garcia-full',
      characterId: 'character-garcia-full',
      name: 'Garcia de Terra'
    });
    cy.reload();
    cy.visit('/workspace');
    cy.contains('h1', 'Writing Workspace').should('be.visible');
    cy.contains('Cypress Smoke Project · Alpha Scene').should('be.visible');

    cy.get('.tiptap-editor')
      .click()
      .type(
        '{selectall}"Garcia, get your head in the game!" Blatnor shouted.{enter}Garcia checked the seal.',
        {delay: 0}
      );

    cy.wait(1000);
    cy.get('button[aria-label^="Open review drawer"]').click();
    cy.contains('button', 'Run project review').click();
    cy.contains('Project review found').should('be.visible');
    cy.contains('.tiptap-editor [data-consistency-id]', 'Garcia').click();

    cy.contains('option', 'Garcia de Terra · Characters').should('exist');
    cy.contains('option', 'Garcia de Terra · Character Tools').should('not.exist');
    cy.contains('select option', 'Garcia de Terra · Characters')
      .invoke('val')
      .then((value) => {
        expect(value).to.be.a('string').and.match(/^entity:/);
        cy.contains('select option', 'Garcia de Terra · Characters')
          .parent()
          .select(value as string);
      });
    cy.contains('button', 'Connect to existing').click();
    cy.contains('[role="status"]', 'Connected "Garcia" as an alias').should('be.visible');
    cy.location('pathname').should('eq', '/workspace');
    cy.contains('.tiptap-editor [data-consistency-id]', 'Garcia').should('not.exist');
    cy.contains('.tiptap-editor [data-lore-id]', 'Garcia').should('be.visible');
    cy.contains('button', 'Connect to existing').should('not.exist');
  });

  it('keeps natural prose around known character canon out of stray review highlights', () => {
    seedWorldBibleCharacterWithToolsProfile({
      entityId: 'entity-garcia-deterra',
      characterId: 'character-garcia-deterra',
      name: 'Garcia deTerra'
    });
    cy.reload();
    cy.visit('/workspace');
    cy.contains('h1', 'Writing Workspace').should('be.visible');
    cy.contains('Cypress Smoke Project · Alpha Scene').should('be.visible');

    cy.get('.tiptap-editor')
      .click()
      .type(
        "{selectall}It's Garcia deTerra, Detective Garcia deTerra. Ordinary traffic opened around the station.",
        {delay: 0}
      );

    cy.get('.tiptap-editor [data-lore-id="entity-garcia-deterra"]')
      .should('have.length', 2);
    cy.contains('.tiptap-editor [data-lore-id="entity-garcia-deterra"]', 'Garcia deTerra')
      .should('be.visible');
    cy.contains('.tiptap-editor [data-lore-id="entity-garcia-deterra"]', 'Detective Garcia deTerra')
      .should('be.visible');
    cy.contains('.tiptap-editor [data-consistency-id]', /^Garcia$/)
      .should('not.exist');
    cy.contains('.tiptap-editor [data-consistency-id]', /^Detective$/)
      .should('not.exist');
    cy.contains('.tiptap-editor [data-consistency-id]', /^Ordinary$/)
      .should('not.exist');

    cy.wait(3200);
    cy.get('button[aria-label^="Open review drawer"]')
      .should('contain.text', 'Review clear');
  });

  it('keeps review counts and highlights in sync after character canonicalization across scenes', () => {
    cy.visit('/workspace');
    cy.contains('h1', 'Writing Workspace').should('be.visible');
    cy.contains('Cypress Smoke Project · Alpha Scene').should('be.visible');

    cy.get('.tiptap-editor')
      .click()
      .type('{selectall}Kael hated the dungeon.{enter}All he wanted was a muffin.', {
        delay: 0
      });

    cy.wait(1000);
    cy.get('button[aria-label^="Open review drawer"]').click();
    cy.contains('button', 'Run project review').click();
    cy.contains('Project review found').should('be.visible');
    cy.contains('.tiptap-editor [data-consistency-id]', 'Kael')
      .click();
    cy.contains('button', /Add Character|Add to World|Create character|Create record/).click();
    cy.contains('[role="status"]', 'Kael').should('be.visible');
    cy.contains('.tiptap-editor [data-lore-id]', 'Kael').should('be.visible');
    cy.get('button[aria-label^="Open review drawer"]')
      .invoke('text')
      .should('match', /Review clear/);

    cy.contains('button', /^Scenes$/).first().click();
    cy.contains('Beta Scene').click();
    cy.contains('Cypress Smoke Project · Beta Scene').should('be.visible');

    cy.get('.tiptap-editor')
      .click()
      .type(
        '{selectall}"Kaelor, get your head in the game!" Blatnor shouted.{enter}Kael thought to himself, "no."',
        {delay: 0}
      );

    cy.get('button[aria-label^="Open review drawer"]', {timeout: 10000})
      .should('contain.text', '2 review later');
    cy.contains('.tiptap-editor [data-consistency-id]', 'Kaelor').should('not.exist');
    cy.contains('.tiptap-editor [data-consistency-id]', 'Blatnor').should('not.exist');

    seedWorldBibleCharacterWithToolsProfile({
      entityId: 'entity-kaelor',
      characterId: 'character-kaelor',
      name: 'Kaelor'
    });

    cy.visit('/workspace');
    cy.contains('Beta Scene').click();
    cy.contains('Cypress Smoke Project · Beta Scene').should('be.visible');
    cy.wait(1000);

    cy.contains('.tiptap-editor [data-consistency-id]', 'Kaelor').should('not.exist');
    cy.contains('.tiptap-editor [data-consistency-id]', 'Blatnor').should('not.exist');
    cy.contains('.tiptap-editor [data-lore-id]', 'Kaelor').should('be.visible');
    cy.get('button[aria-label^="Open review drawer"]').should('contain.text', '1 review later');
  });

  it('removes lore highlights after deleting World Bible canon even if a tools profile remains', () => {
    seedWorldBibleCharacterWithToolsProfile({
      entityId: 'entity-garcia-full',
      characterId: 'character-garcia-full',
      name: 'Garcia de Terra',
      alias: 'Garcia'
    });
    setSeededProjectMode('litrpg');
    cy.reload();
    cy.visit('/workspace');
    cy.contains('h1', 'Writing Workspace').should('be.visible');

    cy.get('.tiptap-editor')
      .click()
      .type('{selectall}Garcia de Terra entered quietly. Garcia checked the seal.', {
        delay: 0
      });

    cy.contains('.tiptap-editor [data-lore-id]', 'Garcia de Terra').should('be.visible');
    cy.contains('.tiptap-editor [data-lore-id]', 'Garcia').should('be.visible');

    cy.visit('/world-bible');
    cy.contains('h1', 'World Bible').should('be.visible');
    cy.contains('li', 'Garcia de Terra')
      .contains('button', 'Delete')
      .click();
    cy.contains('[role="dialog"]', 'Delete this entity?')
      .should('be.visible')
      .within(() => {
        cy.contains('button', 'Delete').click();
      });
    cy.contains('[role="status"]', 'Entry deleted.').should('be.visible');

    cy.visit('/workspace');
    cy.contains('h1', 'Writing Workspace').should('be.visible');

    cy.contains('.tiptap-editor [data-lore-id]', 'Garcia de Terra').should('not.exist');
    cy.contains('.tiptap-editor [data-lore-id]', 'Garcia').should('not.exist');
  });
});
