import type {ChapterCard} from '../../entityTypes';
import {itemKeys, TAG_GROUP, VIEWPOINT_GROUP, type BoardFilterOption} from './boardLinks';

/*
 * The Corkboard's grid (Slice 4.119): chapters in board order against one
 * group of what they link to, such as characters or tags. It shows where each
 * one is and is not; a gap is a fact about the plan, not a mistake.
 */

export interface GridCell {
  isViewpoint: boolean;
  onCard: boolean;
  beatTitles: string[];
}

export interface BoardGrid {
  columns: BoardFilterOption[];
  rows: Array<{card: ChapterCard; number: number; cells: Array<GridCell | null>}>;
}

/** The groups a grid can show. Viewpoint is marked on characters instead of having its own. */
export const gridGroups = (options: BoardFilterOption[]): string[] =>
  [...new Set(options.map((option) => option.group))].filter((group) => group !== VIEWPOINT_GROUP);

export function buildBoardGrid(cards: ChapterCard[], options: BoardFilterOption[], group: string): BoardGrid {
  const inGroup = options.filter((option) => option.group === group);
  // Tags keep their order, so "clue 2" follows "clue 1"; records start with the most present.
  const columns = group === TAG_GROUP ? inGroup : [...inGroup].sort((a, b) => b.cardCount - a.cardCount || a.label.localeCompare(b.label, undefined, {numeric: true}));
  const rows = cards.map((card, index) => {
    const cardKeys = new Set(itemKeys(card));
    const beats = card.plotPoints.map((point) => ({title: point.title.trim() || 'Untitled beat', keys: itemKeys(point)}));
    return {
      card,
      number: index + 1,
      cells: columns.map(({key}): GridCell | null => {
        const isViewpoint = key.startsWith('record:') && cardKeys.has(key.replace('record:', 'viewpoint:'));
        // `itemKeys` counts a viewpoint character as on the card.
        const onCard = cardKeys.has(key);
        const beatTitles = beats.filter((beat) => beat.keys.includes(key)).map((beat) => beat.title);
        return onCard || beatTitles.length > 0 ? {isViewpoint, onCard, beatTitles} : null;
      })
    };
  });
  return {columns, rows};
}

const beatCount = (count: number) => `${count} beat${count === 1 ? '' : 's'}`;

/** The few characters in a cell: "POV", a number of beats, or both; "Card" when it is on no beat. */
export const cellText = ({isViewpoint, beatTitles}: GridCell): string =>
  [...(isViewpoint ? ['POV'] : []), ...(beatTitles.length > 0 ? [String(beatTitles.length)] : [])].join(' ') || 'Card';

/** The same in words, for a screen reader. */
export const cellDescription = ({isViewpoint, onCard, beatTitles}: GridCell): string => [
  ...(isViewpoint ? ['viewpoint'] : onCard ? ['on the card'] : []),
  ...(beatTitles.length > 0 ? [`in ${beatCount(beatTitles.length)}`] : [])
].join(', ');
