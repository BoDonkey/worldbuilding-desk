import {describe, expect, it} from 'vitest';
import type {BoardRecord} from '../services/corkboard/boardLinks';
import {beatFromForm, mergeOpenLinks, type BeatFormValues} from './useBeatForm';

const record = (id: string, label: string): BoardRecord =>
  ({id, label, name: 'Ash', group: 'Characters', isCharacter: true, names: ['Ash']});
const values = (patch: Partial<BeatFormValues>): BeatFormValues =>
  ({title: ' The door ', when: ' dawn ', notes: '', links: {entityIds: [], tags: ['key']}, linkDraft: '', ...patch});

describe('beatFromForm', () => {
  it('saves a link that was typed but not added', () => {
    expect(beatFromForm(values({linkDraft: 'ash'}), [record('a', 'Ash')], []))
      .toEqual({title: 'The door', when: 'dawn', notes: '', entityIds: ['a'], tags: ['key']});
  });

  it('waits when the typed name fits two records or records are not loaded', () => {
    expect(beatFromForm(values({linkDraft: 'Ash'}), [record('a', 'Ash (Characters)'), record('b', 'Ash (Places)')], [])).toBeNull();
    expect(beatFromForm(values({linkDraft: 'Ash'}), null, [])).toBeNull();
    expect(beatFromForm(values({}), null, [])).toMatchObject({title: 'The door'});
    expect(beatFromForm(values({title: ' '}), [], [])).toBeNull();
  });
});

describe('mergeOpenLinks', () => {
  const links = (...entityIds: string[]) => ({entityIds, tags: []});
  it('keeps links added elsewhere while the form was open, and the form\'s own changes', () => {
    // Opened with a and b; the form removed a and added c; "Link all" added d.
    expect(mergeOpenLinks(links('a', 'b'), links('b', 'c'), links('a', 'b', 'd')).entityIds).toEqual(['b', 'c', 'd']);
    // Removed elsewhere stays removed.
    expect(mergeOpenLinks(links('a', 'b'), links('a', 'b'), links('b')).entityIds).toEqual(['b']);
  });
});
