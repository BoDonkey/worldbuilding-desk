import {describe, expect, it} from 'vitest';
import type {ChapterCard, WritingDocument} from '../../entityTypes';
import {buildStoryDashboard} from '../dashboard/storyDashboard';
import {boardWordsLines, cardWordsDetail, cardWordsLine, parseTarget} from './wordCounts';

const card = (id: string, sceneIds: string[], targetWords?: number): ChapterCard =>
  ({id, projectId: 'p', title: id, summary: '', status: 'planned', order: 0, sceneIds, targetWords, plotPoints: [], createdAt: 0, updatedAt: 0});
const scene = (id: string, count: number): WritingDocument =>
  ({id, projectId: 'p', title: id, content: `<p>${'word '.repeat(count)}</p>`, createdAt: 0, updatedAt: 0});

const cards = [card('a', ['one', 'two'], 3000), card('b', ['two']), card('c', [], 1500), card('d', ['deleted']), card('e', ['empty'])];
const dashboard = buildStoryDashboard({
  documents: [scene('one', 1200), scene('two', 1), scene('unlinked', 50), scene('empty', 0)],
  events: [], cards, ruleset: null, mechanicsEnabled: false
});

describe('Corkboard word counts', () => {
  it('states the count, the target, or that there is nothing to count', () => {
    expect(cards.map((entry) => cardWordsLine(entry, dashboard.chapters))).toEqual([
      '1,201 of 3,000 words', '1 word', 'No linked scene · target 1,500', null, '0 words'
    ]);
    expect(cardWordsDetail(cards[0]!, dashboard.chapters)).toBe('1,201 of 3,000 words, in 2 linked scenes');
    expect(cardWordsDetail(cards[3]!, dashboard.chapters)).toBe('No linked scene to count yet.');
  });

  it('counts a scene on two cards once in the total', () => {
    expect(boardWordsLines(cards, dashboard)).toEqual([
      '1,201 words in linked scenes', 'Targets add up to 4,500, on 2 of 5 cards'
    ]);
    expect(boardWordsLines([card('x', [])], {chapters: [], scenes: []})).toEqual([]);
  });

  it('reads a target with or without a comma, and clears it', () => {
    expect(['3,000', ' 2500 ', '', '0', 'none', '99999999'].map(parseTarget)).toEqual([3000, 2500, undefined, undefined, undefined, 1_000_000]);
  });
});
