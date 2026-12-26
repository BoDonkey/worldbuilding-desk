import type {ChapterCard, EntityCategory, PlotPoint, WorldEntity} from '../../entityTypes';
import {isCharacterCategory} from '../characters/characterIdentity';
import {isLocationCategory} from '../worldBible/locationCategory';
import {deriveFirstNameAlias} from '../worldBible/worldBibleCanonicalization';

/*
 * Characters, places, and tags on Corkboard cards and beats (Slice 4.117).
 * A link points at a World Bible record; a tag is the author's own word for a
 * subplot, a clue, or anything else. Links are planning notes: they never write
 * to the record, and a name found in the plan is only offered, never linked
 * without the author.
 */

export interface BoardLinks {
  entityIds: string[];
  tags: string[];
}

export interface BoardRecord {
  id: string;
  /** The record's name, with its category when another record shares the name. */
  label: string;
  name: string;
  /** "Characters", "Places", or the category's own name. */
  group: string;
  isCharacter: boolean;
  /** The name, its aliases, and a character's first name when no one shares it. */
  names: string[];
}

export const CHARACTER_GROUP = 'Characters';
export const PLACE_GROUP = 'Places';
export const TAG_MAX_CHARS = 60;

const fold = (value: string) => value.trim().toLocaleLowerCase();
const uniqueBy = <T>(items: T[], key: (item: T) => string): T[] => {
  const seen = new Set<string>();
  return items.filter((item) => !seen.has(key(item)) && seen.add(key(item)));
};
const countBy = (values: string[]): Map<string, number> => {
  const counts = new Map<string, number>();
  values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  return counts;
};

export const linksOf = (item: {entityIds?: string[]; tags?: string[]}): BoardLinks => ({
  entityIds: item.entityIds ?? [],
  tags: item.tags ?? []
});

export const cleanTag = (value: string): string =>
  value.replace(/^[\s#]+/, '').replace(/\s+/g, ' ').trim().slice(0, TAG_MAX_CHARS).trim();

/** Adds tags once each, ignoring case, and keeps the spelling the board already uses. */
export function mergeTags(current: string[], added: string[], known: string[] = []): string[] {
  const spelling = new Map([...known, ...current].map((tag) => [fold(tag), tag]));
  return uniqueBy([...current, ...added.map(cleanTag).filter(Boolean).map((tag) => spelling.get(fold(tag)) ?? tag)], fold);
}

export function buildBoardRecords(
  entities: WorldEntity[],
  categories: EntityCategory[],
  aliases: Array<{entityId?: string; targetId: string; alias: string}>
): BoardRecord[] {
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const named = entities.filter((entity) => entity.name.trim());
  const nameCounts = countBy(named.map((entity) => fold(entity.name)));
  const isCharacter = (entity: WorldEntity) => {
    const category = categoryById.get(entity.categoryId);
    return Boolean(category && isCharacterCategory(category));
  };
  const firstNames = countBy(named.filter(isCharacter)
    .map((entity) => fold(deriveFirstNameAlias(entity.name) ?? entity.name)));

  const labels = new Map<string, number>();
  return named
    .map((entity): BoardRecord => {
      const category = categoryById.get(entity.categoryId);
      const name = entity.name.trim();
      const group = isCharacter(entity) ? CHARACTER_GROUP : isLocationCategory(category) ? PLACE_GROUP : category?.name ?? 'Other records';
      let label = (nameCounts.get(fold(name)) ?? 0) > 1 ? `${name} (${category?.name ?? group})` : name;
      const repeats = (labels.get(fold(label)) ?? 0) + 1;
      labels.set(fold(label), repeats);
      if (repeats > 1) label = `${label} ${repeats}`;
      const firstName = isCharacter(entity) ? deriveFirstNameAlias(name) : null;
      return {
        id: entity.id,
        label,
        name,
        group,
        isCharacter: isCharacter(entity),
        names: uniqueBy([
          name,
          ...aliases.filter((alias) => (alias.entityId ?? alias.targetId) === entity.id).map((alias) => alias.alias.trim()),
          ...(firstName && firstNames.get(fold(firstName)) === 1 ? [firstName] : [])
        ].filter(Boolean), fold)
      };
    })
    .sort((a, b) => groupRank(a.group) - groupRank(b.group) || a.group.localeCompare(b.group) || a.label.localeCompare(b.label));
}

const groupRank = (group: string) => (group === CHARACTER_GROUP ? 0 : group === PLACE_GROUP ? 1 : 2);

export type EntryMatch =
  | {kind: 'empty'}
  | {kind: 'record'; record: BoardRecord}
  | {kind: 'ambiguous'}
  | {kind: 'tag'; tag: string};

/** What typed text would add: a record by its name or alias, else a tag. "#Leo" is always a tag. */
export function matchEntry(text: string, records: BoardRecord[]): EntryMatch {
  const typed = fold(text);
  const tag = cleanTag(text);
  if (!tag) return {kind: 'empty'};
  if (typed.startsWith('#')) return {kind: 'tag', tag};
  const byLabel = records.find((record) => fold(record.label) === typed);
  if (byLabel) return {kind: 'record', record: byLabel};
  for (const matches of [
    records.filter((record) => fold(record.name) === typed),
    records.filter((record) => record.names.some((name) => fold(name) === typed))
  ]) {
    if (matches.length === 1) return {kind: 'record', record: matches[0]!};
    if (matches.length > 1) return {kind: 'ambiguous'};
  }
  return {kind: 'tag', tag};
}

/** The links with the typed entry added, or null when it names more than one record. */
export function addEntry(links: BoardLinks, text: string, records: BoardRecord[], knownTags: string[]): BoardLinks | null {
  const match = matchEntry(text, records);
  if (match.kind === 'ambiguous') return null;
  if (match.kind === 'empty') return links;
  return match.kind === 'record'
    ? {...links, entityIds: [...new Set([...links.entityIds, match.record.id])]}
    : {...links, tags: mergeTags(links.tags, [match.tag], knownTags)};
}

/** Every tag on the board, in alphabetical order. */
export const boardTags = (cards: ChapterCard[]): string[] =>
  mergeTags([], cards.flatMap((card) => [...(card.tags ?? []), ...card.plotPoints.flatMap((point) => point.tags ?? [])]))
    .sort((a, b) => a.localeCompare(b, undefined, {numeric: true}));

export interface UnlinkedMention {
  record: BoardRecord;
  onCard: boolean;
  beatIds: string[];
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Records named in a card or its beats but not linked there. Capitals must
 * match, so a character called Will is not found in "she will go".
 */
export function findUnlinkedMentions(card: ChapterCard, records: BoardRecord[]): UnlinkedMention[] {
  const cardText = `${card.title}\n${card.summary}`;
  const beats = card.plotPoints.map((point) => ({point, text: `${point.title}\n${point.notes ?? ''}`}));
  return records.flatMap((record) => {
    const names = record.names.filter((name) => name.length > 1).sort((a, b) => b.length - a.length).map(escapeRegExp);
    if (names.length === 0) return [];
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(?:${names.join('|')})(?![\\p{L}\\p{N}])`, 'u');
    const isOnCard = card.viewpointEntityId === record.id || (card.entityIds ?? []).includes(record.id);
    const onCard = !isOnCard && pattern.test(cardText);
    const beatIds = beats
      .filter(({point, text}) => !(point.entityIds ?? []).includes(record.id) && pattern.test(text))
      .map(({point}) => point.id);
    return onCard || beatIds.length > 0 ? [{record, onCard, beatIds}] : [];
  });
}

export interface BoardFilterOption {
  key: string;
  label: string;
  group: string;
  /** Cards it is on, counting their beats. */
  cardCount: number;
}

export const VIEWPOINT_GROUP = 'Viewpoint';
export const TAG_GROUP = 'Tags';

export const itemKeys = (item: ChapterCard | PlotPoint): string[] => [
  ...(item.entityIds ?? []).map((id) => `record:${id}`),
  ...(item.tags ?? []).map((tag) => `tag:${fold(tag)}`),
  ...('viewpointEntityId' in item && item.viewpointEntityId
    ? [`record:${item.viewpointEntityId}`, `viewpoint:${item.viewpointEntityId}`]
    : [])
];

/** What the board can be filtered by: only what is on it, with how many cards each is on. */
export function buildFilterOptions(cards: ChapterCard[], records: BoardRecord[]): BoardFilterOption[] {
  const counts = countBy(cards.flatMap((card) => [...new Set([card, ...card.plotPoints].flatMap(itemKeys))]));
  const option = (key: string, label: string, group: string) => {
    const cardCount = counts.get(key);
    return cardCount ? [{key, label, group, cardCount}] : [];
  };
  return [
    ...records.flatMap((record) => option(`viewpoint:${record.id}`, record.label, VIEWPOINT_GROUP)),
    ...records.flatMap((record) => option(`record:${record.id}`, record.label, record.group)),
    ...boardTags(cards).flatMap((tag) => option(`tag:${fold(tag)}`, tag, TAG_GROUP))
  ];
}

/** Cards that have every chosen item, on the card or on any of its beats. Board order is kept. */
export const filterCards = (cards: ChapterCard[], keys: string[]): ChapterCard[] =>
  keys.length === 0 ? cards : cards.filter((card) => {
    const onCard = new Set([card, ...card.plotPoints].flatMap(itemKeys));
    return keys.every((key) => onCard.has(key));
  });

/** Whether a beat itself has any chosen item, so it can be pointed out on a matching card. */
export const beatMatchesFilter = (point: PlotPoint, keys: string[]): boolean =>
  itemKeys(point).some((key) => keys.includes(key));
