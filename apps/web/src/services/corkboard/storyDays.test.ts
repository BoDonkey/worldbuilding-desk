import {describe, expect, it} from 'vitest';
import type {ChapterCard, PlotPoint, StoryDay} from '../../entityTypes';
import {
  addDay, addToDay, canSuggestDays, mergeDay, moveDay, moveInDay, moveToDay, removeFromDay, suggestDays, unplacedItems
} from './storyDays';

const beat = (id: string, when?: string): PlotPoint => ({id, chapterCardId: 'c', title: id, when, order: 0, createdAt: 0, updatedAt: 0});
const card = (id: string, when?: string, plotPoints: PlotPoint[] = []): ChapterCard =>
  ({id, projectId: 'p', title: id, when, summary: '', status: 'planned', order: 0, plotPoints, createdAt: 0, updatedAt: 0});
const day = (id: string, ...itemIds: string[]): StoryDay => ({id, name: id, itemIds});
const ids = () => {
  let next = 0;
  return () => `new-${++next}`;
};
const shape = (days: StoryDay[]) => days.map((entry) => [entry.name, entry.itemIds]);

describe('suggesting story days', () => {
  const cards = [
    card('one', 'Tue Dec 8, morning', [beat('b1', '5 p.m.'), beat('b2', 'tue dec 8, noon')]),
    card('two', 'Tue  Dec 8, after 5 p.m.'),
    card('three', 'ten years earlier', [beat('b3', 'Tue Dec 8, dawn')]),
    card('four', 'Thu Dec 10, evening, and Fri Dec 11'),
    card('five')
  ];

  it('groups by the words before the first comma, in the order the story is told', () => {
    expect(shape(suggestDays(cards, [], ids()))).toEqual([
      ['Tue Dec 8', ['one', 'two', 'b3']], ['ten years earlier', ['three']], ['Thu Dec 10', ['four']]
    ]);
  });

  it('leaves the author\'s days alone and only adds what is on none', () => {
    const mine = [{...day('x', 'two'), name: 'The past'}, {...day('y'), name: 'TUE DEC 8'}];
    expect(shape(suggestDays(cards, mine, ids()))).toEqual([
      ['The past', ['two']], ['TUE DEC 8', ['one', 'b3']], ['ten years earlier', ['three']], ['Thu Dec 10', ['four']]
    ]);
    expect(mine[1]!.itemIds).toEqual([]);
  });

  it('lists what is on no day, and stops offering when nothing is left to add', () => {
    const days = suggestDays(cards, [], ids());
    expect(unplacedItems(cards, days).map((item) => item.id)).toEqual(['b1', 'b2', 'five']);
    expect(canSuggestDays(cards, days)).toBe(false);
    expect(canSuggestDays(cards, [])).toBe(true);
  });
});

describe('arranging story days', () => {
  it('adds a day where it is asked for, or at the end', () => {
    const days = [day('a'), day('b')];
    expect(addDay(days, 'new', 1).map((entry) => entry.id)).toEqual(['a', 'new', 'b']);
    expect(addDay(days, 'new', 0).map((entry) => entry.id)).toEqual(['new', 'a', 'b']);
    expect(addDay(days, 'new').map((entry) => entry.id)).toEqual(['a', 'b', 'new']);
  });

  it('lets an item be on two days, once each', () => {
    const days = addToDay(addToDay([day('a', 'x'), day('b')], 'b', 'x'), 'b', 'x');
    expect(shape(days)).toEqual([['a', ['x']], ['b', ['x']]]);
    expect(shape(moveToDay(days, 'a', 'b', 'x'))).toEqual([['a', []], ['b', ['x']]]);
    expect(shape(removeFromDay(days, 'a', 'x'))).toEqual([['a', []], ['b', ['x']]]);
  });

  it('merges, reorders days, and ignores a move past the end', () => {
    const days = [day('a', 'x', 'y'), day('b', 'y', 'z')];
    expect(shape(mergeDay(days, 'a', 'b'))).toEqual([['b', ['y', 'z', 'x']]]);
    expect(mergeDay(days, 'a', 'gone')).toBe(days);
    expect(moveDay(days, 'b', -1).map((entry) => entry.id)).toEqual(['b', 'a']);
    expect(moveDay(days, 'a', -1)).toBe(days);
  });

  it('moves past the next item the author can see, not a deleted one', () => {
    expect(shape(moveInDay([day('a', 'x', 'deleted', 'y')], 'a', 'y', -1, new Set(['x', 'y'])))).toEqual([['a', ['y', 'x']]]);
  });
});
