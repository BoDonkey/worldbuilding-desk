import {describe, expect, it} from 'vitest';
import type {LoreDocument, LoreDocumentLink} from '../../entityTypes';
import {findCharacterCardNotes} from './characterCardNotes';

const note = (id: string, source: LoreDocument['source']): LoreDocument => ({
  id, projectId: 'p1', title: id, kind: 'character_dossier', format: 'plain_text', content: '', source,
  status: 'active', createdAt: 1, updatedAt: 1
});
const link = (loreDocumentId: string, targetId: string): LoreDocumentLink => ({
  id: `${loreDocumentId}-${targetId}`, projectId: 'p1', loreDocumentId, targetType: 'entity', targetId,
  relationship: 'mentions', createdAt: 1
});

describe('findCharacterCardNotes', () => {
  it('finds only notes a card import made for this record alone', () => {
    const notes = [
      note('card', {type: 'import', fileName: 'oren.PNG'}),
      note('lorebook', {type: 'import', fileName: 'oren.json'}),
      note('shared', {type: 'import', fileName: 'oren.json'}),
      note('other-card', {type: 'import', fileName: 'mara.png'}),
      note('dossier', {type: 'import', fileName: 'oren.md'}),
      note('typed', {type: 'manual'}),
      note('unlinked', {type: 'import', fileName: 'lost.json'})
    ];
    const links = [
      link('card', 'oren'), link('lorebook', 'oren'), link('shared', 'oren'), link('shared', 'mara'),
      link('other-card', 'mara'), link('dossier', 'oren'), link('typed', 'oren')
    ];
    expect(findCharacterCardNotes('oren', notes, links).map(({id}) => id)).toEqual(['card', 'lorebook']);
  });
});
