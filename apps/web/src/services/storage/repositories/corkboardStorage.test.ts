import 'fake-indexeddb/auto';
import {describe, expect, it} from 'vitest';
import type {ChapterCard} from '../../../entityTypes';
import {getChapterCardsByProjectId, saveChapterCards} from './corkboardStorage';

const card = (id: string, order: number, beats: string[]): ChapterCard => ({
  id,
  projectId: 'corkboard-storage',
  title: id,
  summary: '',
  status: 'planned',
  order,
  plotPoints: beats.map((beat, index) => ({
    id: beat, chapterCardId: id, title: beat, order: index, createdAt: 0, updatedAt: 0
  })),
  createdAt: 0,
  updatedAt: 0
});
const stored = async () =>
  (await getChapterCardsByProjectId('corkboard-storage')).map((entry) => [entry.id, entry.plotPoints.map((point) => point.id)]);

describe('saveChapterCards', () => {
  it('stores and deletes cards together, and stores nothing when one card fails', async () => {
    await saveChapterCards([card('a', 0, ['one', 'two']), card('b', 1, []), card('c', 2, [])]);
    await saveChapterCards([card('a', 0, ['one', 'two'])], ['c']);
    expect(await stored()).toEqual([['a', ['one', 'two']], ['b', []]]);

    // The source card is written first; the target cannot be cloned.
    const unstorable = {...card('b', 1, ['two']), title: (() => '') as unknown as string};
    await expect(saveChapterCards([card('a', 0, ['one']), unstorable])).rejects.toBeTruthy();
    expect(await stored()).toEqual([['a', ['one', 'two']], ['b', []]]);
  });
});
