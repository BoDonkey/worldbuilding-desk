import {describe, expect, it} from 'vitest';
import type {
  CanonicalFact,
  Character,
  CharacterSheet,
  EntityCategory,
  WorldEntity
} from '../../entityTypes';
import type {ConsistencyAlias} from '../storage';
import {
  createCharacterTransferPayload,
  prepareCharacterTransferImport,
  type CharacterTransferPayloadV1
} from './characterTransferService';

const category = (projectId = 'source'): EntityCategory => ({
  id: 'category-characters',
  projectId,
  kind: 'character',
  name: 'Characters',
  slug: 'characters',
  fieldSchema: [],
  createdAt: 1
});

const entity = (projectId = 'source'): WorldEntity => ({
  id: 'entity-mira',
  projectId,
  categoryId: 'category-characters',
  name: 'Mira Voss',
  fields: {},
  links: [],
  createdAt: 1,
  updatedAt: 1
});

const character = (entityId?: string): Character => ({
  id: 'character-mira',
  projectId: 'source',
  entityId,
  name: 'Mira Voss',
  fields: {role: 'Cartographer'},
  createdAt: 1,
  updatedAt: 1
});

const sheet = (characterEntityId?: string): CharacterSheet => ({
  id: 'sheet-mira',
  projectId: 'source',
  characterId: 'character-mira',
  characterEntityId,
  name: 'Mira Voss',
  level: 2,
  experience: 10,
  stats: [],
  resources: [],
  inventory: [],
  createdAt: 1,
  updatedAt: 1
});

const alias: ConsistencyAlias = {
  id: 'alias-mira',
  projectId: 'source',
  targetType: 'character',
  targetId: 'character-mira',
  alias: 'The Wayfinder',
  createdAt: 1,
  updatedAt: 1
};

const fact: CanonicalFact = {
  id: 'fact-mira',
  projectId: 'source',
  targetType: 'character',
  targetId: 'character-mira',
  targetName: 'Mira Voss',
  factType: 'occupation',
  value: 'Cartographer',
  acceptedAt: 1,
  updatedAt: 1
};

describe('character package transfer', () => {
  it('exports v2 with canonical identity records and rebases legacy character facts', () => {
    const payload = createCharacterTransferPayload({
      projectName: 'Source',
      includeSheets: true,
      exportedAt: 10,
      categories: [category()],
      entities: [entity()],
      aliases: [alias],
      canonicalFacts: [{...fact, validFromSceneId: 'source-scene-1', validUntilSceneId: 'source-scene-3'}],
      characters: [character('entity-mira')],
      characterSheets: [sheet('entity-mira')]
    });

    expect(payload.schemaVersion).toBe(2);
    expect(payload.packageType).toBe('full');
    expect(payload.data.categories).toHaveLength(1);
    expect(payload.data.entities).toHaveLength(1);
    expect(payload.data.characters[0].entityId).toBe('entity-mira');
    expect(payload.data.characterSheets[0].characterEntityId).toBe('entity-mira');
    expect(payload.data.consistencyAliases[0]).toMatchObject({
      targetType: 'entity',
      targetId: 'entity-mira',
      entityId: 'entity-mira'
    });
    expect(payload.data.canonicalFacts[0]).toMatchObject({
      targetType: 'entity',
      targetId: 'entity-mira'
    });
  });

  it('exports one selected canonical character without requiring an extension', () => {
    const orin = {...entity(), id: 'entity-orin', name: 'Orin'};
    const payload = createCharacterTransferPayload({
      projectName: 'Source',
      includeSheets: true,
      entityIds: ['entity-orin'],
      exportedAt: 10,
      categories: [category()],
      entities: [entity(), orin],
      aliases: [
        {...alias, targetType: 'entity', targetId: 'entity-orin', entityId: 'entity-orin'}
      ],
      canonicalFacts: [
        {...fact, targetType: 'entity', targetId: 'entity-orin', targetName: 'Orin'}
      ],
      characters: [character('entity-mira')],
      characterSheets: [sheet('entity-mira')]
    });

    expect(payload.data.entities).toEqual([orin]);
    expect(payload.data.categories).toEqual([category()]);
    expect(payload.data.consistencyAliases).toHaveLength(1);
    expect(payload.data.canonicalFacts).toHaveLength(1);
    expect(payload.data.characters).toEqual([]);
    expect(payload.data.characterSheets).toEqual([]);

    const prepared = prepareCharacterTransferImport({
      payload,
      projectId: 'target',
      includeSheets: true,
      existingCategories: [],
      existingEntities: [],
      generatedAt: 20
    });
    expect(prepared.entities).toHaveLength(1);
    expect(prepared.entities[0].name).toBe('Orin');
    expect(prepared.characters).toEqual([]);
    expect(prepared.characterSheets).toEqual([]);
  });

  it('carries the selected characters\' images and remaps their ids and portrait (4.100b)', () => {
    const orin = {...entity(), id: 'entity-orin', name: 'Orin'};
    const image = (id: string, entityId: string) => ({
      id, projectId: 'source', entityId, dataUrl: 'data:image/png;base64,AAAA', mimeType: 'image/png',
      width: 4, height: 2, byteLength: 3, createdAt: 1
    });
    const mira = {...entity(), portrait: {imageId: 'image-mira', thumbnailDataUrl: 'data:image/webp;base64,BB'}};
    const payload = createCharacterTransferPayload({
      projectName: 'Source',
      includeSheets: false,
      entityIds: ['entity-mira'],
      exportedAt: 10,
      categories: [category()],
      entities: [mira, orin],
      aliases: [],
      canonicalFacts: [],
      characters: [],
      characterSheets: [],
      entityImages: [image('image-mira', 'entity-mira'), image('image-orin', 'entity-orin')]
    });
    expect(payload.data.entityImages?.map((item) => item.id)).toEqual(['image-mira']);

    const prepared = prepareCharacterTransferImport({
      payload, projectId: 'target', includeSheets: false, existingCategories: [], existingEntities: [], generatedAt: 20
    });
    const [imported] = prepared.entities;
    expect(prepared.entityImages).toHaveLength(1);
    const [copy] = prepared.entityImages;
    expect(copy.id).not.toBe('image-mira');
    expect(copy).toMatchObject({projectId: 'target', entityId: imported.id, dataUrl: 'data:image/png;base64,AAAA'});
    expect(imported.portrait).toEqual({imageId: copy.id, thumbnailDataUrl: 'data:image/webp;base64,BB'});

    // A package written before images, or one whose portrait image is missing, imports without a portrait.
    const withoutImages = {...payload, data: {...payload.data, entityImages: undefined}};
    const older = prepareCharacterTransferImport({
      payload: withoutImages, projectId: 'target', includeSheets: false, existingCategories: [], existingEntities: [], generatedAt: 20
    });
    expect(older.entityImages).toEqual([]);
    expect(older.entities[0].portrait).toBeUndefined();
  });

  it('imports v1 through exact-unique classification and conserves unresolved records', () => {
    const payload: CharacterTransferPayloadV1 = {
      schemaVersion: 1,
      kind: 'characters',
      packageType: 'full',
      exportedAt: 10,
      sourceProjectName: 'Legacy',
      data: {
        characters: [character(), {...character(), id: 'character-tam', name: 'Tam'}],
        characterSheets: [sheet()]
      }
    };
    const prepared = prepareCharacterTransferImport({
      payload,
      projectId: 'target',
      includeSheets: true,
      existingCategories: [category('target')],
      existingEntities: [entity('target')],
      generatedAt: 20
    });

    const mira = prepared.characters.find((record) => record.name === 'Mira Voss');
    const tam = prepared.characters.find((record) => record.name === 'Tam');
    expect(mira?.entityId).toBe('entity-mira');
    expect(tam?.entityId).toBeUndefined();
    expect(prepared.characterSheets[0].characterId).toBe(mira?.id);
    expect(prepared.characterSheets[0].characterEntityId).toBe('entity-mira');
    expect(prepared.actorResolutions).toHaveLength(2);
    expect(prepared.identityReport.classifiedRecordCount).toBe(4);
    expect(
      prepared.identityReport.records.find((record) => record.name === 'Tam')?.classification
    ).toBe('tools-only-orphan');
  });

  it('conserves unresolved character-targeted aliases and facts through v2 remapping', () => {
    const orphan = {...character(), id: 'character-tam', name: 'Tam'};
    const payload = createCharacterTransferPayload({
      projectName: 'Source',
      includeSheets: false,
      exportedAt: 10,
      categories: [category()],
      entities: [entity()],
      aliases: [{...alias, id: 'alias-tam', targetId: orphan.id, alias: 'T'}],
      canonicalFacts: [{...fact, id: 'fact-tam', targetId: orphan.id, targetName: 'Tam'}],
      characters: [orphan],
      characterSheets: []
    });

    expect(payload.data.entities).toEqual([]);
    expect(payload.data.consistencyAliases[0]).toMatchObject({
      targetType: 'character',
      targetId: orphan.id
    });
    expect(payload.data.canonicalFacts[0]).toMatchObject({
      targetType: 'character',
      targetId: orphan.id
    });

    const prepared = prepareCharacterTransferImport({
      payload,
      projectId: 'target',
      includeSheets: false,
      existingCategories: [],
      existingEntities: [],
      generatedAt: 20
    });
    expect(prepared.characters[0].entityId).toBeUndefined();
    expect(prepared.consistencyAliases[0]).toMatchObject({
      targetType: 'character',
      targetId: prepared.characters[0].id
    });
    expect(prepared.canonicalFacts[0]).toMatchObject({
      targetType: 'character',
      targetId: prepared.characters[0].id
    });
  });

  it('rejects a v2 character whose claimed canonical identity is absent', () => {
    const payload = createCharacterTransferPayload({
      projectName: 'Source',
      includeSheets: false,
      exportedAt: 10,
      categories: [category()],
      entities: [entity()],
      aliases: [],
      canonicalFacts: [],
      characters: [character('entity-mira')],
      characterSheets: []
    });
    payload.data.entities = [];

    expect(() =>
      prepareCharacterTransferImport({
        payload,
        projectId: 'target',
        includeSheets: false,
        existingCategories: [],
        existingEntities: []
      })
    ).toThrow('references missing canonical identity');
  });

  it('round-trips v2 counts while remapping every identity link to the target project', () => {
    const payload = createCharacterTransferPayload({
      projectName: 'Source',
      includeSheets: true,
      exportedAt: 10,
      categories: [category()],
      entities: [entity()],
      aliases: [alias],
      canonicalFacts: [{...fact, validFromSceneId: 'source-scene-1', validUntilSceneId: 'source-scene-3'}],
      characters: [character('entity-mira')],
      characterSheets: [sheet('entity-mira')]
    });
    const prepared = prepareCharacterTransferImport({
      payload,
      projectId: 'target',
      includeSheets: true,
      existingCategories: [{...category('target'), id: 'general-characters', kind: 'general'}],
      existingEntities: [],
      generatedAt: 20
    });

    expect(prepared.categories).toHaveLength(payload.data.categories.length);
    expect(prepared.entities).toHaveLength(payload.data.entities.length);
    expect(prepared.consistencyAliases).toHaveLength(payload.data.consistencyAliases.length);
    expect(prepared.canonicalFacts).toHaveLength(payload.data.canonicalFacts.length);
    expect(prepared.characters).toHaveLength(payload.data.characters.length);
    expect(prepared.characterSheets).toHaveLength(payload.data.characterSheets.length);

    const importedEntityId = prepared.entities[0].id;
    expect(importedEntityId).not.toBe('entity-mira');
    expect(prepared.entities[0].projectId).toBe('target');
    expect(prepared.entities[0].categoryId).toBe(prepared.categories[0].id);
    expect(prepared.entities[0].categoryId).not.toBe('general-characters');
    expect(prepared.characters[0].entityId).toBe(importedEntityId);
    expect(prepared.characterSheets[0].characterEntityId).toBe(importedEntityId);
    expect(prepared.consistencyAliases[0]).toMatchObject({
      projectId: 'target',
      targetType: 'entity',
      targetId: importedEntityId
    });
    expect(prepared.canonicalFacts[0]).toMatchObject({
      projectId: 'target',
      targetType: 'entity',
      targetId: importedEntityId
    });
    expect(prepared.canonicalFacts[0].validFromSceneId).toBeUndefined();
    expect(prepared.canonicalFacts[0].validUntilSceneId).toBeUndefined();
  });
});
