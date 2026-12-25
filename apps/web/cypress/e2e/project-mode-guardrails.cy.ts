import {DB_NAME, DB_VERSION} from '../../src/services/storage/db';

/** `gameSystems` turns Game Systems on in General Fiction, which hides the toggles (4.88). */
function setSeededProjectMode(
  projectMode: 'general' | 'litrpg' | 'game',
  gameSystems = projectMode !== 'general'
): Cypress.Chainable<void> {
  const enableGameSystems = projectMode !== 'general';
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
              projectMode,
              featureToggles: {
                enableGameSystems: gameSystems,
                enableRuntimeModifiers: enableGameSystems,
                enableSettlementAndZoneSystems: enableGameSystems,
                enableRuleAuthoring: enableGameSystems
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

function seedWorldBibleReviewQueueItem(): Cypress.Chainable<void> {
  return cy.window().then(
    (win) =>
      new Cypress.Promise<void>((resolve, reject) => {
        const now = Date.now();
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
            fieldSchema: [
              {key: 'description', label: 'Description', type: 'textarea', required: true},
              {key: 'age', label: 'Age', type: 'text'},
              {key: 'role', label: 'Role', type: 'text'},
              {key: 'notes', label: 'Notes', type: 'textarea'}
            ],
            createdAt: now
          });
          tx.objectStore('entities').put({
            id: 'entity-review-kael',
            projectId: 'cypress-project-1',
            categoryId: 'characters',
            name: 'Kael Review',
            fields: {
              age: '31',
              role: 'Scout'
            },
            needsCompletion: true,
            links: [],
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

function seedShortNameAliasReviewItem(): Cypress.Chainable<void> {
  return cy.window().then(
    (win) =>
      new Cypress.Promise<void>((resolve, reject) => {
        const now = Date.now();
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
            fieldSchema: [
              {key: 'description', label: 'Description', type: 'textarea', required: true},
              {key: 'age', label: 'Age', type: 'text'},
              {key: 'role', label: 'Role', type: 'text'},
              {key: 'notes', label: 'Notes', type: 'textarea'}
            ],
            createdAt: now
          });
          tx.objectStore('entities').put({
            id: 'entity-garcia-full',
            projectId: 'cypress-project-1',
            categoryId: 'characters',
            name: 'Garcia de Terra',
            fields: {
              description: '<p>Royal envoy.</p>',
              role: 'Envoy'
            },
            needsCompletion: false,
            links: [],
            createdAt: now,
            updatedAt: now
          });
          tx.objectStore('entities').put({
            id: 'entity-garcia-short',
            projectId: 'cypress-project-1',
            categoryId: 'characters',
            name: 'Garcia',
            fields: {},
            needsCompletion: true,
            links: [],
            createdAt: now + 1,
            updatedAt: now + 1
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

describe('Project mode guardrails', () => {
  beforeEach(() => {
    cy.viewport(1400, 1000);
    cy.visit('/');
    cy.seedSmokeProjectData();
    setSeededProjectMode('general');
    cy.reload();
    cy.contains('h2', 'Cypress Smoke Project').should('be.visible');
  });

  it('shows only first-release modes, hides mechanics toolbar actions, and preserves an existing game project', () => {
    cy.viewport(390, 844);
    cy.visit('/workspace');
    cy.contains('h1', 'Writing Workspace').should('be.visible');
    cy.contains('button', 'Insert Status Block').should('not.exist');
    cy.contains('button', 'Refresh Placeholders').should('not.exist');

    cy.visit('/projects');
    cy.contains('label', 'Project Type').find('select').then(($select) => {
      expect([...$select[0].options].map((option) => option.value)).to.deep.equal([
        'general',
        'litrpg'
      ]);
    });

    cy.visit('/settings');
    cy.ensureSettingsSectionOpen('Project Mode');
    cy.contains('summary', 'Project Mode').closest('details').find('select').then(($select) => {
      expect([...$select[0].options].map((option) => option.value)).to.deep.equal([
        'litrpg',
        'general'
      ]);
    });
    cy.ensureSettingsSectionOpen('Feature Toggles');
    cy.contains('summary', 'Feature Toggles').closest('details').within(() => {
      cy.contains('Mechanics and rulesets are off in General Fiction').should('contain', 'switch Project Mode to');
      cy.get('input[type="checkbox"]').should('not.exist');
    });
    // An older General Fiction project with Game Systems on keeps its toggles so it can turn them off.
    setSeededProjectMode('general', true);
    cy.visit('/settings');
    cy.ensureSettingsSectionOpen('Feature Toggles');
    cy.contains('label', 'Enable Game Systems').find('input').should('be.checked');
    cy.visit('/workspace');
    cy.contains('button', 'Insert Status Block').should('be.visible');
    cy.contains('button', 'Refresh Placeholders').should('be.visible');

    setSeededProjectMode('game');
    cy.visit('/settings');
    cy.ensureSettingsSectionOpen('Project Mode');
    cy.contains('summary', 'Project Mode').closest('details').find('select')
      .should('have.value', 'game')
      .find('option[value="game"]')
      .should('have.text', 'Game Simulation');
  });

  it('hides ruleset, sheets, and compendium surfaces for general fiction', () => {
    cy.contains('nav a', 'Ruleset').should('not.exist');
    cy.contains('nav a', 'Compendium').should('not.exist');
    cy.contains('button', 'Problems Power Cannot Solve').should('not.exist');

    cy.visit('/characters');
    cy.location('pathname').should('eq', '/world-bible');
    cy.contains('h1', 'World Bible').should('be.visible');
    cy.contains('h2', 'Characters').should('be.visible');
    cy.get('section[aria-label="Characters canon"]')
      .find('button')
      .then(($buttons) => {
        expect([...$buttons].map((button) => button.textContent?.trim())).to.deep.equal([
          'Create Manually',
          'Start from a description',
          'Import a character card',
          'Import Docs',
          'Paste Text'
        ]);
      });
    cy.contains('h2', 'New Character').should('not.exist');
    cy.contains('h2', 'Characters')
      .parents('section[aria-label="Characters canon"]')
      .should('be.visible');
    cy.contains('button', 'Create Manually').should('be.visible');
    cy.contains('button', 'Create Manually').click();
    cy.get('section[aria-label="Characters canon"]').should('not.exist');
    cy.contains('form button', 'Cancel').click();
    cy.get('section[aria-label="Characters canon"]').should('be.visible');
    cy.contains('button', 'Create Manually').click();
    cy.get('form').then(($form) => {
      const formText = $form.text();
      expect(formText).to.include('Canon and aliases');
      expect(formText).to.include('Name');
      expect(formText).to.include('Alternative names');
      expect(formText.indexOf('Name')).to.be.lessThan(formText.indexOf('Age'));
      expect(formText.indexOf('Age')).to.be.lessThan(formText.indexOf('Role'));
      expect(formText.indexOf('Role')).to.be.lessThan(formText.indexOf('Description'));
    });
    cy.contains('[role="tab"]', 'Canon').should('have.attr', 'aria-selected', 'true');
    cy.contains('[role="tab"]', 'Notes').should('not.exist');
    cy.contains('[role="tab"]', 'Mechanics').should('not.exist');
    cy.contains('button', 'Sheets').should('not.exist');
    cy.contains('button', 'Export Roster + Sheets').should('not.exist');
    cy.contains('button', 'Import Roster + Sheets').should('not.exist');
    cy.contains('button', 'Open Sheet').should('not.exist');
    cy.contains('[data-rich-text-variant="character"] span', 'Description')
      .closest('[data-rich-text-variant]')
      .should('have.attr', 'data-rich-text-variant', 'character')
      .find('.tiptap-editor')
      .should('exist');
    cy.contains('[data-rich-text-variant="character"] span', 'Notes').should('not.exist');
    cy.contains('label', 'Name').find('input').type('General Character');
    cy.contains('button', 'Create Canon Record').click();
    cy.contains('[class*="entityName"]', 'General Character')
      .parents('li')
      .first()
      .within(() => cy.contains('button', 'Edit').click());
    cy.contains('[role="tab"]', 'Canon').should('have.attr', 'aria-selected', 'true');
    cy.contains('strong', 'Add character section').should('be.visible');
    cy.get('input[placeholder="Education, Traumas, Addictions..."]').type('Education');
    cy.contains('button', 'Add Section').click();
    cy.contains('[data-rich-text-variant="character"] span', 'Education')
      .closest('[data-rich-text-variant]')
      .should('have.attr', 'data-rich-text-variant', 'character')
      .find('.tiptap-editor')
      .should('exist');
    cy.get('form').then(($form) => {
      const formText = $form.text();
      expect(formText.indexOf('Description')).to.be.lessThan(formText.indexOf('Education'));
      expect(formText.indexOf('Education')).to.be.lessThan(
        formText.indexOf('Add character section')
      );
    });
    cy.contains('[role="tab"]', 'Notes').click();
    cy.contains('[data-rich-text-variant="character"] span', 'Notes')
      .closest('[data-rich-text-variant]')
      .should('have.attr', 'data-rich-text-variant', 'character')
      .find('.tiptap-editor')
      .should('exist');
    cy.contains('[data-rich-text-variant="character"] span', 'Education').should('not.exist');
    cy.contains('strong', 'Add character section').should('not.exist');
    cy.get('[class*="content"]').should('have.css', 'display', 'grid');

    cy.visit('/ruleset');
    cy.location('pathname').should('eq', '/workspace');
    cy.contains('h1', 'Writing Workspace').should('be.visible');
  });

  it('keeps the game-system pages open across a reload, and closed when game systems are off (4.114)', () => {
    const pages = ['/sheets', '/ruleset', '/compendium'];
    setSeededProjectMode('litrpg');
    pages.forEach((page) => {
      cy.visit(page);
      cy.get('main h1').should('be.visible').and('not.have.text', 'Writing Workspace');
      cy.location('pathname').should('eq', page);
    });
    setSeededProjectMode('general');
    pages.forEach((page) => {
      cy.visit(page);
      cy.contains('h1', 'Writing Workspace').should('be.visible');
      cy.location('pathname').should('eq', '/workspace');
    });
  });

  it('imports pasted character notes into rich review fields for general fiction', () => {
    cy.visit('/characters');
    cy.location('pathname').should('eq', '/world-bible');
    cy.get('section[aria-label="Characters canon"]').should('be.visible');
    cy.get('section[aria-label="Characters canon"]')
      .contains('button', 'Paste Text')
      .should('be.visible')
      .click();
    cy.contains('h2', 'Paste Character').should('be.visible');
    cy.get('section[aria-label="Paste import text"] textarea').type(
      [
        'Name: Mira Voss',
        'Age: 34',
        'Role: Cartographer',
        '',
        'Background:',
        'Mira mapped the undercity after the lantern guild vanished.',
        '',
        'Voice:',
        'Dry, precise, and fond of unfinished jokes.'
      ].join('\n')
    );
    cy.contains('button', 'Review Paste').click();

    cy.contains('h2', 'Import Preview').should('be.visible');
    cy.get('input[value="Mira Voss"]').should('be.visible');
    cy.contains('span', '2 headings detected').should('be.visible');
    cy.contains('strong', 'Choose where each heading goes').should('be.visible');
    cy.get('select[aria-label="Destination for Background"]').should(
      'have.value',
      'new:Background'
    );
    cy.get('select[aria-label="Destination for Voice"]').select('New field: Voice');
    cy.contains('button', 'Import and open').click();

    cy.contains('h2', 'Edit Character Canon').should('be.visible');
    cy.contains('label', 'Name').find('input').should('have.value', 'Mira Voss');
    cy.contains('span', 'Description')
      .closest('[class*="container"]')
      .should('have.attr', 'data-rich-text-variant', 'character')
      .find('.tiptap-editor')
      .should('contain.text', 'Name: Mira Voss')
      .should('not.contain.text', 'Mira mapped the undercity');
    cy.contains('[role="tab"]', 'Mechanics').should('not.exist');
    cy.contains('[role="tab"]', 'Canon').should('have.attr', 'aria-selected', 'true');
    cy.contains('span', 'Background')
      .closest('[class*="container"]')
      .should('have.attr', 'data-rich-text-variant', 'character')
      .find('.tiptap-editor')
      .should('contain.text', 'Mira mapped the undercity');
    cy.contains('span', 'Voice')
      .closest('[class*="container"]')
      .should('have.attr', 'data-rich-text-variant', 'character')
      .find('.tiptap-editor')
      .should('contain.text', 'Dry, precise');
  });

  it('opens the form AI helper without background generation', () => {
    cy.visit('/characters');
    cy.location('pathname').should('eq', '/world-bible');
    cy.get('section[aria-label="Characters canon"]').should('be.visible');
    cy.contains('button', 'Create Manually').click();
    cy.contains('h2', 'New Character Canon').should('be.visible');
    cy.contains('button', 'AI helper').click();
    cy.get('section[aria-label="World Bible AI helper"]').within(() => {
      cy.contains('strong', 'AI helper').should('be.visible');
      cy.contains('Highlight text in an assistant response').should('be.visible');
      cy.contains('button', 'Preview action').should('be.disabled');
    });
    cy.get('form').find('input').first().should('have.value', '');
  });

  it('creates an item from description before revealing the full editor', () => {
    cy.visit('/world-bible');
    cy.contains('button', 'Items').click();
    cy.get('section[aria-label="Items canon"]')
      .contains('button', 'Create Manually')
      .click();

    cy.contains('h3', 'Describe the item').should('be.visible');
    cy.contains('button', 'AI helper').should('not.exist');
    cy.contains('label', 'Alternative names').should('not.exist');
    cy.contains('label', 'Rarity').should('not.exist');

    cy.contains('label', 'Name').find('input').type('The Silver-Sewn Ring');
    cy.contains('span', 'Description')
      .closest('[class*="container"]')
      .find('.ProseMirror')
      .type('A weathered ring that warms near forgotten doors.');

    cy.contains('button', 'Show all item details').click();
    cy.contains('label', 'Alternative names').should('be.visible');
    cy.contains('label', 'Rarity').should('be.visible');
    cy.contains('button', 'Hide extra item details').click();
    cy.contains('button', 'Save Item').click();

    cy.contains('[role="status"]', 'Item saved.').should('be.visible');
    cy.contains('li', 'The Silver-Sewn Ring').within(() => {
      cy.contains('A weathered ring that warms near forgotten doors.').should('be.visible');
      cy.contains('button', 'Edit').click();
    });

    cy.contains('h2', 'Edit Item').should('be.visible');
    cy.contains('label', 'Alternative names').should('be.visible');
    cy.contains('label', 'Rarity').should('be.visible');
    cy.contains('span', 'Description')
      .closest('[class*="container"]')
      .find('.ProseMirror')
      .should('contain.text', 'A weathered ring that warms near forgotten doors.');
  });

  it('keeps World Bible review cards low density and clears completion state', () => {
    seedWorldBibleReviewQueueItem();
    cy.visit('/world-bible');
    cy.contains('h2', 'Queue Focus').should('not.exist');
    cy.contains('h2', 'Review Queue Items').should('not.exist');
    cy.contains('button', 'Open queue mode').should('not.exist');
    cy.contains('button', 'Focus first item').should('not.exist');
    cy.contains('button', /^Ignore \(/).should('not.exist');
    cy.contains('li', 'Kael Review').within(() => {
      cy.contains('span', 'Needs completion').should('be.visible');
      cy.contains('button', 'Edit').should('be.visible');
      cy.contains('button', 'Mark reviewed').should('be.visible');
      cy.contains('button', 'Delete').should('be.visible');
      cy.contains('button', 'Mark reviewed + next').should('not.exist');
      cy.contains('button', 'Merge matches').should('not.exist');
      cy.contains('button', 'Review aliases').should('not.exist');
      cy.contains('button', 'Resolve names').should('not.exist');
      cy.contains('button', 'Mark reviewed').click();
      cy.contains('span', 'Needs completion').should('not.exist');
      cy.contains('button', 'Mark reviewed').should('not.exist');
    });
  });

  it('offers and completes a direct short-name to full-name alias action', () => {
    seedShortNameAliasReviewItem();
    cy.visit('/world-bible');
    cy.contains('[class*="entityName"]', /^Garcia$/)
      .parents('li')
      .first()
      .within(() => {
        cy.contains('span', 'Needs completion').should('be.visible');
        cy.contains('span', 'Names need review').should('be.visible');
        cy.contains('button', 'Resolve names').click();
      });
    cy.contains('strong', 'Possible canonical character overlaps').should('be.visible');
    cy.contains('button', 'Make Garcia an alias of Garcia de Terra')
      .should('be.visible')
      .click();
    cy.contains('[role="dialog"]', 'Convert "Garcia" into an alias of "Garcia de Terra"?')
      .should('be.visible')
      .within(() => {
        cy.contains('button', 'Convert').click();
      });
    cy.contains(
      '[role="status"]',
      '"Garcia" converted into an alias of "Garcia de Terra".'
    ).should('be.visible');
    cy.contains('button', 'Cancel').click();
    cy.contains('[class*="entityName"]', /^Garcia$/).should('not.exist');
    cy.contains('li', 'Garcia de Terra').within(() => {
      cy.contains('span', 'Names need review').should('not.exist');
      cy.contains('button', 'Mark reviewed').should('not.exist');
    });
  });

  it('clears the active project summary after deleting the last project', () => {
    cy.visit('/projects');
    cy.contains('button', 'Open Workspace').should('be.visible');

    cy.get('li')
      .filter(':contains("Cypress Smoke Project")')
      .first()
      .within(() => {
        cy.contains('button', 'Delete').click();
      });

    cy.contains('[role="dialog"]', 'Delete project "Cypress Smoke Project"?')
      .should('be.visible')
      .within(() => {
        cy.contains('button', 'Delete').click();
      });

    cy.contains('[role="status"]', 'Project deleted.').should('be.visible');
    cy.contains('No projects yet. Create one to get started.').should('be.visible');
    cy.contains('button', 'Open Workspace').should('not.exist');

    cy.visit('/workspace');
    cy.contains('No active project.').should('be.visible');
  });

  it('omits ruleset and compendium commands for general fiction', () => {
    cy.visit('/workspace');
    cy.get('[data-workspace-root="true"]').should('be.visible');
    cy.contains('button', 'Search').click();
    cy.get('[role="dialog"][aria-label="Command palette"]').should('be.visible');

    cy.contains('button', 'Go to Ruleset').should('not.exist');
    cy.contains('button', 'Go to Compendium').should('not.exist');
    cy.contains('button', 'Workspace: Open Context - Ruleset').should('not.exist');
    cy.contains('button', 'Workspace: Open Context - Compendium').should('not.exist');
  });
});
