import type {ChapterCard, PlotPoint, StoryDay} from '../../entityTypes';

/*
 * Story days beside the Corkboard (Slice 4.120): cards and beats grouped by
 * when they happen, in an order the author sets. The board stays the order the
 * story is told, and nothing compares the two. "When" is never read as a date;
 * days are only suggested from the words before its first comma.
 */

export interface DayItem {
  id: string;
  card: ChapterCard;
  chapterNumber: number;
  /** Set when the item is one beat rather than the whole chapter. */
  beat?: PlotPoint;
  beatNumber?: number;
}

const fold = (value: string) => value.replace(/\s+/g, ' ').trim().toLocaleLowerCase();

/** Every card and beat, in the order the story is told. */
export function dayItems(cards: ChapterCard[]): DayItem[] {
  return cards.flatMap((card, index) => [
    {id: card.id, card, chapterNumber: index + 1},
    ...card.plotPoints.map((beat, beatIndex) => ({id: beat.id, card, chapterNumber: index + 1, beat, beatNumber: beatIndex + 1}))
  ]);
}

export const itemWhen = (item: DayItem): string => (item.beat ?? item.card).when?.trim() ?? '';

export function itemLabel({card, chapterNumber, beat, beatNumber}: DayItem): string {
  return beat
    ? `Ch ${chapterNumber}, beat ${beatNumber}: ${beat.title.trim() || 'Untitled beat'}`
    : `Ch ${chapterNumber}: ${card.title.trim() || 'Untitled chapter'}`;
}

/** The name a When suggests: "Tue Dec 8, after 5 p.m." gives "Tue Dec 8". */
export const suggestedDayName = (when: string | undefined): string => (when ?? '').split(',')[0]!.replace(/\s+/g, ' ').trim();

/** Cards on no day, and beats on no day that have a When of their own. */
export function unplacedItems(cards: ChapterCard[], days: StoryDay[]): DayItem[] {
  const placed = new Set(days.flatMap((day) => day.itemIds));
  return dayItems(cards).filter((item) => !placed.has(item.id) && (!item.beat || itemWhen(item)));
}

/**
 * Adds what is on no day yet: a card to the day its When names, making the day
 * if there is none, in the order the story is told. A beat joins a day only by
 * name, since its When is often just a time ("5 p.m.").
 */
export function suggestDays(cards: ChapterCard[], days: StoryDay[], newId: () => string = () => crypto.randomUUID()): StoryDay[] {
  const next = days.map((day) => ({...day, itemIds: [...day.itemIds]}));
  const unplaced = unplacedItems(cards, days);
  const find = (name: string) => next.find((day) => fold(day.name) === fold(name));
  for (const item of unplaced.filter((entry) => !entry.beat)) {
    const name = suggestedDayName(itemWhen(item));
    if (!name) continue;
    const day = find(name);
    if (day) day.itemIds.push(item.id);
    else next.push({id: newId(), name, itemIds: [item.id]});
  }
  for (const item of unplaced.filter((entry) => entry.beat)) {
    const day = find(suggestedDayName(itemWhen(item)));
    // Under its own card's day already.
    if (day && !day.itemIds.includes(item.card.id)) day.itemIds.push(item.id);
  }
  return next;
}

/** Whether `suggestDays` would add anything. */
export const canSuggestDays = (cards: ChapterCard[], days: StoryDay[]): boolean => {
  const count = (list: StoryDay[]) => list.reduce((sum, day) => sum + day.itemIds.length, 0);
  return count(suggestDays(cards, days, () => 'new')) > count(days);
};

const moveBy = <T>(list: T[], index: number, direction: -1 | 1): T[] => {
  const target = index + direction;
  if (index < 0 || target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target]!, next[index]!];
  return next;
};
const updateDay = (days: StoryDay[], dayId: string, update: (day: StoryDay) => StoryDay) =>
  days.map((day) => (day.id === dayId ? update(day) : day));

/** Adds an empty day at `index`, or at the end. */
export const addDay = (days: StoryDay[], id: string, index = days.length): StoryDay[] =>
  [...days.slice(0, index), {id, name: '', itemIds: []}, ...days.slice(index)];
export const renameDay = (days: StoryDay[], dayId: string, name: string) => updateDay(days, dayId, (day) => ({...day, name: name.trim()}));
export const removeDay = (days: StoryDay[], dayId: string) => days.filter((day) => day.id !== dayId);
export const moveDay = (days: StoryDay[], dayId: string, direction: -1 | 1) =>
  moveBy(days, days.findIndex((day) => day.id === dayId), direction);

/** An item may be on several days: a chapter can run past midnight. */
export const addToDay = (days: StoryDay[], dayId: string, itemId: string) =>
  updateDay(days, dayId, (day) => (day.itemIds.includes(itemId) ? day : {...day, itemIds: [...day.itemIds, itemId]}));
export const removeFromDay = (days: StoryDay[], dayId: string, itemId: string) =>
  updateDay(days, dayId, (day) => ({...day, itemIds: day.itemIds.filter((id) => id !== itemId)}));
export const moveToDay = (days: StoryDay[], fromId: string, toId: string, itemId: string) =>
  addToDay(removeFromDay(days, fromId, itemId), toId, itemId);

/** Moves an item past its neighbour among `visibleIds`, stepping over items that no longer exist. */
export const moveInDay = (days: StoryDay[], dayId: string, itemId: string, direction: -1 | 1, visibleIds: Set<string>) =>
  updateDay(days, dayId, (day) => {
    const visible = day.itemIds.filter((id) => visibleIds.has(id));
    return {...day, itemIds: moveBy(visible, visible.indexOf(itemId), direction)};
  });

/** Puts one day's items at the end of another and removes it. */
export function mergeDay(days: StoryDay[], fromId: string, intoId: string): StoryDay[] {
  const from = days.find((day) => day.id === fromId);
  if (!from || fromId === intoId || !days.some((day) => day.id === intoId)) return days;
  return removeDay(from.itemIds.reduce((next, itemId) => addToDay(next, intoId, itemId), days), fromId);
}
