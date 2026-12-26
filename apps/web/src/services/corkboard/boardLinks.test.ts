import {describe, expect, it} from 'vitest';
import type {ChapterCard, EntityCategory, PlotPoint, WorldEntity} from '../../entityTypes';
import {
  addEntry, beatMatchesFilter, boardTags, buildBoardRecords, buildFilterOptions, filterCards, findUnlinkedMentions, matchEntry, mergeTags
} from './boardLinks';

const category = (id: string, name: string, kind: EntityCategory['kind'] = 'general'): EntityCategory =>
  ({id, projectId: 'p', kind, name, slug: name.toLowerCase(), fieldSchema: [], createdAt: 0});
const entity = (id: string, name: string, categoryId: string): WorldEntity =>
  ({id, projectId: 'p', categoryId, name, fields: {}, links: [], createdAt: 0, updatedAt: 0});
const point = (id: string, patch: Partial<PlotPoint> = {}): PlotPoint =>
  ({id, chapterCardId: 'c', title: '', order: 0, createdAt: 0, updatedAt: 0, ...patch});
const card = (id: string, patch: Partial<ChapterCard> = {}): ChapterCard =>
  ({id, projectId: 'p', title: '', summary: '', status: 'planned', order: 0, plotPoints: [], createdAt: 0, updatedAt: 0, ...patch});

const records = buildBoardRecords(
  [
    entity('vault', 'Salt Vault', 'loc'), entity('sera', 'Sera Vale', 'chr'), entity('will', 'Will', 'chr'),
    entity('tam', 'Tam Reed', 'chr'), entity('tam2', 'Tam Orr', 'chr'),
    entity('ash1', 'Ash', 'chr'), entity('ash2', 'Ash', 'fac')
  ],
  [category('fac', 'Factions'), category('loc', 'Locations'), category('chr', 'Characters', 'character')],
  [{targetId: 'sera', alias: 'the Warden'}]
);
const none = {entityIds: [], tags: []};

describe('board records', () => {
  it('lists characters, then places, then the rest, and tells same names apart', () => {
    expect(records.map((record) => [record.label, record.group])).toEqual([
      ['Ash (Characters)', 'Characters'], ['Sera Vale', 'Characters'], ['Tam Orr', 'Characters'], ['Tam Reed', 'Characters'],
      ['Will', 'Characters'], ['Salt Vault', 'Places'], ['Ash (Factions)', 'Factions']
    ]);
  });

  it('uses a first name only when one character has it', () => {
    expect(records.find((record) => record.id === 'sera')!.names).toEqual(['Sera Vale', 'the Warden', 'Sera']);
    expect(records.find((record) => record.id === 'tam')!.names).toEqual(['Tam Reed']);
  });
});

describe('adding by typing', () => {
  it('links a record by name, alias, or first name, and makes a tag of anything else', () => {
    for (const typed of ['sera vale', 'The Warden', ' Sera ']) {
      expect(matchEntry(typed, records)).toMatchObject({kind: 'record', record: {id: 'sera'}});
    }
    expect(matchEntry('plant 10', records)).toEqual({kind: 'tag', tag: 'plant 10'});
    expect(matchEntry('#Sera', records)).toEqual({kind: 'tag', tag: 'Sera'});
    expect(matchEntry(' # ', records)).toEqual({kind: 'empty'});
  });

  it('does not guess between two records with one name', () => {
    expect(matchEntry('Ash', records)).toEqual({kind: 'ambiguous'});
    expect(addEntry(none, 'Ash', records, [])).toBeNull();
    expect(addEntry(none, 'Ash (Factions)', records, [])!.entityIds).toEqual(['ash2']);
  });

  it('adds each item once, in the spelling the board already uses', () => {
    expect(addEntry({entityIds: ['sera'], tags: []}, 'Sera', records, [])!.entityIds).toEqual(['sera']);
    expect(addEntry(none, 'the key', records, ['The Key'])!.tags).toEqual(['The Key']);
    expect(mergeTags(['The Key'], ['the key', ' ', 'Debt'])).toEqual(['The Key', 'Debt']);
  });
});

describe('names already written on a card', () => {
  it('says where each unlinked name is, and leaves out what is linked', () => {
    const found = findUnlinkedMentions(card('c', {
      summary: 'POV Sera. They will go to the Salt Vault.',
      viewpointEntityId: 'sera',
      plotPoints: [
        point('b1', {title: "Sera's debt", notes: 'Will waits.'}),
        point('b2', {title: 'Serafina leaves'}),
        point('b3', {title: 'Will returns', entityIds: ['will']})
      ]
    }), records);
    expect(found.map(({record, onCard, beatIds}) => [record.id, onCard, beatIds])).toEqual([
      ['sera', false, ['b1']], ['will', false, ['b1']], ['vault', true, []]
    ]);
  });
});

describe('filtering', () => {
  const cards = [
    card('one', {viewpointEntityId: 'sera', tags: ['The Key']}),
    card('two', {plotPoints: [point('b1', {entityIds: ['sera'], tags: ['the key']}), point('b2', {entityIds: ['vault']})]}),
    card('three', {entityIds: ['gone']})
  ];

  it('offers what is on the board, counting a card once', () => {
    expect(buildFilterOptions(cards, records)).toEqual([
      {key: 'viewpoint:sera', label: 'Sera Vale', group: 'Viewpoint', cardCount: 1},
      {key: 'record:sera', label: 'Sera Vale', group: 'Characters', cardCount: 2},
      {key: 'record:vault', label: 'Salt Vault', group: 'Places', cardCount: 1},
      {key: 'tag:the key', label: 'The Key', group: 'Tags', cardCount: 2}
    ]);
    expect(boardTags(cards)).toEqual(['The Key']);
  });

  it('keeps cards that have every choice on the card or its beats, in board order', () => {
    const ids = (keys: string[]) => filterCards(cards, keys).map((entry) => entry.id);
    expect(ids([])).toEqual(['one', 'two', 'three']);
    expect(ids(['record:sera'])).toEqual(['one', 'two']);
    expect(ids(['record:sera', 'record:vault'])).toEqual(['two']);
    expect(ids(['viewpoint:sera'])).toEqual(['one']);
    expect(cards[1]!.plotPoints.map((entry) => beatMatchesFilter(entry, ['record:vault']))).toEqual([false, true]);
  });
});
