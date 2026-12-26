import {describe, expect, it} from 'vitest';
import type {BoardRecord} from '../services/corkboard/boardLinks';
import {beatFromForm, type BeatFormValues} from './useBeatForm';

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
