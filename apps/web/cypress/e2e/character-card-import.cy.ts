import {DB_NAME, DB_VERSION} from '../../src/services/storage/db';

type StoredEntity = {
  id: string;
  name: string;
  needsCompletion?: boolean;
  fields: Record<string, string>;
  portrait?: {imageId: string; thumbnailDataUrl: string};
};
type StoredImage = {id: string; entityId: string; width: number; height: number; dataUrl: string};
type StoredNote = {id: string; title: string; content: string; kind: string};
type StoredLink = {loreDocumentId: string; targetId: string; relationship: string};

const readStore = <T,>(storeName: string): Cypress.Chainable<T[]> =>
  cy.window().then(
    (win) =>
      new Cypress.Promise<T[]>((resolve, reject) => {
        const openRequest = win.indexedDB.open(DB_NAME, DB_VERSION);
        openRequest.onerror = () => reject(openRequest.error);
        openRequest.onsuccess = () => {
          const db = openRequest.result;
          const request = db.transaction([storeName], 'readonly').objectStore(storeName).getAll();
          request.onsuccess = () => {
            resolve(request.result as T[]);
            db.close();
          };
          request.onerror = () => {
            reject(request.error);
            db.close();
          };
        };
      })
  );

const card = (name: string) => ({
  spec: 'chara_card_v3',
  spec_version: '3.0',
  data: {
    name,
    description: '{{char}} keeps the lighthouse on Salt Point.',
    personality: 'Patient, wry.',
    first_mes: '{{char}} trims the wick.',
    system_prompt: 'Never break character.',
    character_book: {entries: [{keys: ['salt point'], content: 'Salt Point floods at spring tide.', comment: 'Salt Point'}]}
  }
});

// A 40 × 20 red PNG: the card's picture.
const PICTURE_PNG =
  'iVBORw0KGgoAAAANSUhEUgAAACgAAAAUCAIAAABwJOjsAAAAJElEQVR4nGM4oaExIIhh1OJRi0ctHrV41OJRi0ctHrV45FgMAK3qay69l+VGAAAAAElFTkSuQmCC';

/** The picture with the card in a `ccv3` tEXt chunk after its header, as SillyTavern writes it. */
function cardPng(value: unknown): Uint8Array {
  const picture = Uint8Array.from(atob(PICTURE_PNG), (char) => char.charCodeAt(0));
  const latin1 = (text: string) => Uint8Array.from(text, (char) => char.charCodeAt(0));
  const utf8 = new TextEncoder().encode(JSON.stringify(value));
  const payload = btoa(Array.from(utf8, (byte) => String.fromCharCode(byte)).join(''));
  const chunk = (type: string, data: Uint8Array) => {
    const out = new Uint8Array(12 + data.length);
    new DataView(out.buffer).setUint32(0, data.length);
    out.set(latin1(type), 4);
    out.set(data, 8);
    return out;
  };
  const parts = [
    // Signature and IHDR (8 + 25 bytes), the card, then the picture's data and end.
    picture.subarray(0, 33),
    chunk('tEXt', latin1(`ccv3\0${payload}`)),
    picture.subarray(33)
  ];
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

const openCardImport = () => {
  cy.contains('[aria-label="World Bible categories"] button', /^Characters$/).click();
  cy.contains('button', 'Import a character card').click();
  return cy.get('[role="dialog"][aria-labelledby="character-card-import-title"]');
};

describe('Character card import (4.69)', () => {
  beforeEach(() => {
    cy.viewport(1400, 1000);
    cy.visit('/');
    cy.seedSmokeProjectData();
    cy.reload();
    cy.contains('h2', 'Cypress Smoke Project').should('be.visible');
    cy.contains('a', 'World Bible').click();
    cy.contains('h1', 'World Bible').should('be.visible');
  });

  it('offers to delete the imported notes with the character, and labels them on the Canvas', () => {
    const importOren = () => {
      openCardImport().within(() => {
        cy.get('input[type="file"]').selectFile(
          {contents: Cypress.Buffer.from(JSON.stringify(card('Oren Vale'))), fileName: 'oren.json', mimeType: 'application/json'},
          {force: true}
        );
        cy.contains('button', 'Create draft character').click();
      });
      cy.get('[role="dialog"]').contains('Created a draft character, Oren Vale.');
      cy.get('[role="dialog"]').contains('button', /^(Done|Close)$/).click();
    };
    const askToDelete = () => {
      cy.contains('li', 'Oren Vale').contains('button', 'Delete').click();
      cy.contains('[role="dialog"]', 'Delete this entity?').as('confirm')
        .should('contain.text', 'Character card: Oren Vale').and('contain.text', 'Oren Vale lorebook: Salt Point');
      cy.get('@confirm').contains('label', 'Also delete these 2 Source Notes').find('input').should('not.be.checked');
    };
    const noteTitles = () => readStore<StoredNote>('lore_documents')
      .then((notes) => notes.map((note) => note.title).filter((title) => title.includes('Oren Vale')));

    importOren();
    askToDelete();
    cy.screenshot('delete-with-notes', {capture: 'viewport'});
    cy.get('@confirm').contains('button', /^Delete$/).click();
    cy.contains('Entry deleted.').should('be.visible');
    noteTitles().should('have.length', 2);

    cy.visit('/world-canvas');
    cy.contains('summary', 'Suggested references').click();
    cy.contains('[data-canvas-reference^="source-note:"]', 'Character card: Oren Vale')
      .should('contain.text', 'Source Note from an imported character card');
    cy.screenshot('canvas-intro', {capture: 'viewport'});

    cy.visit('/world-bible');
    importOren();
    askToDelete();
    cy.get('@confirm').contains('label', 'Also delete these 2 Source Notes').click();
    cy.get('@confirm').contains('button', /^Delete$/).click();
    cy.contains('Entry and its imported Source Notes deleted.').should('be.visible');
    // The two kept by the first delete are still there; the second import's are gone.
    noteTitles().should('have.length', 2);
  });

  it('imports a PNG card as a draft character and Source Notes after a preview', () => {
    openCardImport().within(() => {
      cy.get('input[type="file"]').selectFile(
        {contents: Cypress.Buffer.from(cardPng(card('Oren Vale'))), fileName: 'oren.png', mimeType: 'image/png'},
        {force: true}
      );
      cy.get('input[value="Oren Vale"]').should('be.visible');
      cy.contains('Oren Vale keeps the lighthouse on Salt Point.').should('be.visible');
      cy.contains('Not imported: the card’s chat instructions').should('be.visible');
      cy.contains('li', 'Images:').should('contain.text', '40 × 20').and('contain.text', 'as the character’s portrait');
      cy.contains('label', 'Salt Point').find('input[type="checkbox"]').should('be.checked');
    });
    readStore<StoredEntity>('entities').then((entities) => {
      expect(entities.map((entity) => entity.name)).not.to.include('Oren Vale');
    });

    cy.get('[role="dialog"]').contains('button', 'Create draft character').click();
    cy.get('[role="dialog"]').contains('Created a draft character, Oren Vale. It is marked Needs completion.');

    readStore<StoredEntity>('entities').then((entities) => {
      const oren = entities.find((entity) => entity.name === 'Oren Vale');
      expect(oren?.needsCompletion).to.equal(true);
      expect(oren?.fields.description).to.contain('Oren Vale keeps the lighthouse on Salt Point.');
      expect(oren?.fields.notes).to.contain('Personality:');
      // The card's picture is kept without the card inside it, as the portrait (4.100b).
      readStore<StoredImage>('entity_images').then((images) => {
        const picture = images.find((image) => image.entityId === oren?.id);
        expect(picture).to.include({width: 40, height: 20, dataUrl: `data:image/png;base64,${PICTURE_PNG}`});
        expect(oren?.portrait?.imageId).to.equal(picture?.id);
      });
      readStore<StoredNote>('lore_documents').then((notes) => {
        const cardNote = notes.find((note) => note.title === 'Character card: Oren Vale');
        const lore = notes.find((note) => note.title === 'Oren Vale lorebook: Salt Point');
        expect(cardNote?.content).not.to.contain('Never break character');
        expect(lore?.content).to.equal('Keys: salt point\n\nSalt Point floods at spring tide.');
        readStore<StoredLink>('lore_document_links').then((links) => {
          expect(links.filter((link) => link.targetId === oren?.id).map((link) => link.relationship).sort()).to.deep.equal([
            'mentions',
            'primary_subject'
          ]);
        });
      });
    });
    readStore<{status: string}>('canonical_facts').then((facts) => {
      expect(facts).to.have.length(0);
    });

    cy.get('[role="dialog"]').contains('button', 'Open Oren Vale').click();
    cy.get('[role="dialog"][aria-labelledby="character-card-import-title"]').should('not.exist');
    cy.contains('Oren Vale').should('be.visible');
  });

  it('refuses a damaged card with a reason and asks before reusing a taken name', () => {
    openCardImport().within(() => {
      cy.get('input[type="file"]').selectFile(
        {contents: Cypress.Buffer.from('{"spec":"chara_card_v2","data":{}}'), fileName: 'broken.json', mimeType: 'application/json'},
        {force: true}
      );
      cy.get('[role="alert"]').should('contain.text', 'This character card has no name.');
      cy.contains('button', 'Create draft character').should('not.exist');

      cy.get('input[type="file"]').selectFile(
        {contents: Cypress.Buffer.from(JSON.stringify(card('Wren'))), fileName: 'wren.json', mimeType: 'application/json'},
        {force: true}
      );
      cy.contains('button', 'Create draft character').click();
      cy.contains('Created a draft character, Wren.').should('be.visible');
      cy.contains('button', 'Close').click();
    });

    openCardImport().within(() => {
      cy.get('input[type="file"]').selectFile(
        {contents: Cypress.Buffer.from(JSON.stringify(card('Wren'))), fileName: 'wren-again.json', mimeType: 'application/json'},
        {force: true}
      );
      cy.contains('A character already uses this name').should('be.visible');
      cy.contains('button', 'Create draft character').should('be.disabled');
      cy.contains('label', 'Add the card to Wren').click();
      cy.contains('button', 'Add to Wren').click();
      cy.contains('Added the card to Wren as a Source Note; the character itself is unchanged.').should('be.visible');
    });
    readStore<StoredEntity>('entities').then((entities) => {
      expect(entities.filter((entity) => entity.name === 'Wren')).to.have.length(1);
    });
    readStore<StoredNote>('lore_documents').then((notes) => {
      expect(notes.filter((note) => note.title === 'Character card: Wren')).to.have.length(2);
    });
  });
});
