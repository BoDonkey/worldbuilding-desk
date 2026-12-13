import {DB_NAME, DB_VERSION} from '../../src/services/storage/db';

const PROJECT_ID = 'cypress-project-1';
// 40 × 20 red and 30 × 60 blue PNGs.
const FRONT_PNG =
  'iVBORw0KGgoAAAANSUhEUgAAACgAAAAUCAIAAABwJOjsAAAAJElEQVR4nGM4oaExIIhh1OJRi0ctHrV41OJRi0ctHrV45FgMAK3qay69l+VGAAAAAElFTkSuQmCC';
const SIDE_PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAB4AAAA8CAIAAAD+Np3IAAAAMklEQVR4nO3MMQ0AAAgDsMlBDrKRhQoe0qR3Uz1Holar1Wq1Wq1Wq9VqtVqtVqvV3+oFUknKeY9hylAAAAAASUVORK5CYII=';

type Stored = {id: string; entityId?: string; portrait?: {imageId: string; thumbnailDataUrl: string}};

const readStore = (storeName: string): Cypress.Chainable<Stored[]> =>
  cy.window().then(
    (win) =>
      new Cypress.Promise<Stored[]>((resolve, reject) => {
        const open = win.indexedDB.open(DB_NAME, DB_VERSION);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const request = db.transaction([storeName], 'readonly').objectStore(storeName).getAll();
          request.onsuccess = () => {
            resolve(request.result as Stored[]);
            db.close();
          };
          request.onerror = () => reject(request.error);
        };
      })
  );

function seedMira(win: Window): Promise<void> {
  const now = Date.now();
  return new Promise((resolve, reject) => {
    const open = win.indexedDB.open(DB_NAME, DB_VERSION);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(['entityCategories', 'entities'], 'readwrite');
      tx.objectStore('entityCategories').put({
        id: 'characters', projectId: PROJECT_ID, kind: 'character', name: 'Characters', slug: 'characters',
        fieldSchema: [{key: 'description', label: 'Description', type: 'textarea'}], createdAt: now
      });
      tx.objectStore('entities').put({
        id: 'entity-mira', projectId: PROJECT_ID, categoryId: 'characters', name: 'Mira Voss',
        fields: {description: '<p>A smith in Glass Harbor.</p>'}, links: [], createdAt: now, updatedAt: now
      });
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    };
  });
}

const openMira = () => {
  cy.visit('/world-bible');
  cy.contains('h1', 'World Bible').should('be.visible');
  cy.contains('button', 'Characters').click();
  cy.contains('[class*="entityName"]', /^Mira Voss$/).parents('li').first().within(() => {
    cy.contains('button', 'Edit').click();
  });
};

describe('Record images (4.100)', () => {
  beforeEach(() => {
    cy.viewport(1400, 1000);
    cy.visit('/');
    cy.seedSmokeProjectData();
    cy.window().then((win) => seedMira(win));
    cy.reload();
    cy.contains('strong', 'Cypress Smoke Project').should('be.visible');
  });

  it('adds images, chooses the portrait, removes one, and keeps it through a form save', () => {
    openMira();
    // 4.102: Images sits just under the record heading, above the fields, and
    // outside the record form so its buttons cannot submit it.
    cy.contains('section h3', /^Images$/).closest('section').should(($section) => {
      const section = $section[0];
      expect(section.closest('form'), 'Images outside the record form').to.equal(null);
      const card = section.parentElement as HTMLElement;
      expect(card.querySelector('h2')?.textContent).to.equal('Edit Character Canon');
      const form = card.querySelector('form') as HTMLFormElement;
      expect(form, 'record form after Images').to.exist;
      expect(section.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).to.be.greaterThan(0);
      expect(form.textContent).to.include('Description');
    });
    cy.get('input[aria-label="Add images to Mira Voss"]').selectFile(
      [
        {contents: Cypress.Buffer.from(FRONT_PNG, 'base64'), fileName: 'mira-front.png', mimeType: 'image/png'},
        {contents: Cypress.Buffer.from(SIDE_PNG, 'base64'), fileName: 'mira-side.png', mimeType: 'image/png'},
        {contents: Cypress.Buffer.from('not an image'), fileName: 'notes.txt', mimeType: 'text/plain'}
      ],
      {force: true}
    );
    cy.contains('[role="alert"]', 'Added 2 images. notes.txt is not a PNG, JPEG, WebP, or GIF image.').should('be.visible');

    // The first image becomes the portrait.
    cy.get('ul[aria-label="Images of Mira Voss"] > li').should('have.length', 2);
    cy.contains('ul[aria-label="Images of Mira Voss"] > li', 'mira-front.png')
      .should('contain.text', '40 × 20')
      .and('contain.text', 'Portrait');
    cy.get('img[alt="Portrait of Mira Voss"]').should('be.visible')
      .and(($img) => expect(($img[0] as HTMLImageElement).naturalWidth).to.be.greaterThan(0));

    cy.contains('ul[aria-label="Images of Mira Voss"] > li', 'mira-side.png').within(() => {
      cy.contains('button', 'Use as portrait').click();
    });
    cy.contains('[role="status"]', 'mira-side.png is now the portrait.').should('be.visible');

    cy.get('button[aria-label="View mira-side.png full size"]').click();
    cy.get('[role="dialog"]').should('contain.text', 'mira-side.png').find('img').should('be.visible');
    cy.get('body').type('{esc}');
    cy.get('[role="dialog"]').should('not.exist');

    cy.contains('ul[aria-label="Images of Mira Voss"] > li', 'mira-front.png').within(() => {
      cy.contains('button', 'Remove').click();
    });
    cy.get('[role="alertdialog"], [role="dialog"]').contains('button', 'Remove image').click();
    cy.get('ul[aria-label="Images of Mira Voss"] > li').should('have.length', 1);

    // Saving the form keeps the portrait the panel set.
    cy.contains('button', 'Save Canon Changes').click();
    cy.contains('[class*="entityName"]', /^Mira Voss$/).parents('li').first()
      .find('img').should('have.attr', 'src').and('match', /^data:image\//);

    readStore('entity_images').then((images) => {
      expect(images.map((image) => image.entityId)).to.deep.equal(['entity-mira']);
      readStore('entities').then((entities) => {
        const mira = entities.find((entity) => entity.id === 'entity-mira');
        expect(mira?.portrait?.imageId).to.equal(images[0].id);
        expect(mira?.portrait?.thumbnailDataUrl).to.match(/^data:image\//);
      });
    });

    cy.reload();
    openMira();
    cy.get('ul[aria-label="Images of Mira Voss"] > li').should('have.length', 1)
      .and('contain.text', 'mira-side.png').and('contain.text', 'Portrait');
  });

  it('exports a PNG character card of the portrait (4.100b)', () => {
    openMira();
    cy.contains('[role="tab"]', 'Writing aids').click();
    cy.contains('Choose a portrait under Images to export a PNG card.').should('be.visible');
    cy.contains('button', 'Export character card (PNG)').should('not.exist');

    cy.contains('[role="tab"]', /^Canon$/).click();
    cy.get('input[aria-label="Add images to Mira Voss"]').selectFile(
      {contents: Cypress.Buffer.from(SIDE_PNG, 'base64'), fileName: 'mira-side.png', mimeType: 'image/png'},
      {force: true}
    );
    cy.get('img[alt="Portrait of Mira Voss"]').should('be.visible');

    const blobs: Blob[] = [];
    cy.window().then((win) => {
      const original = win.URL.createObjectURL.bind(win.URL);
      cy.stub(win.URL, 'createObjectURL').callsFake((blob: Blob) => {
        blobs.push(blob);
        return original(blob);
      });
    });
    cy.contains('[role="tab"]', 'Writing aids').click();
    cy.contains('button', 'Export character card (PNG)').click();
    cy.contains('[role="status"]', 'Saved Mira_Voss.card.png.').should('be.visible');

    cy.wrap(null).then(() => {
      expect(blobs).to.have.length(1);
      expect(blobs[0]!.type).to.equal('image/png');
      return blobs[0]!.arrayBuffer();
    }).then((buffer) => {
      const bytes = new Uint8Array(buffer as unknown as ArrayBuffer);
      expect(Array.from(bytes.subarray(1, 4), (byte) => String.fromCharCode(byte)).join('')).to.equal('PNG');
      const view = new DataView(bytes.buffer);
      expect([view.getUint32(16), view.getUint32(20)]).to.deep.equal([30, 60]);
      const latin1 = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
      const start = latin1.indexOf('tEXtchara\0') + 'tEXtchara\0'.length;
      const length = view.getUint32(latin1.indexOf('tEXtchara\0') - 4) - 'chara\0'.length;
      const card = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(latin1.slice(start, start + length)), (c) => c.charCodeAt(0))));
      expect(card.spec).to.equal('chara_card_v2');
      expect(card.data.name).to.equal('Mira Voss');
      expect(card.data.description).to.contain('A smith in Glass Harbor.');
    });
  });
});
