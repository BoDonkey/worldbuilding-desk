import {useMemo} from 'react';
import type {ChapterCard} from '../../entityTypes';
import {buildBoardGrid, cellDescription, cellText, gridGroups} from '../../services/corkboard/boardGrid';
import {TAG_GROUP, type BoardFilterOption} from '../../services/corkboard/boardLinks';
import styles from './BoardGrid.module.css';

interface BoardGridProps {
  cards: ChapterCard[];
  options: BoardFilterOption[];
  /** World Bible records are read after the cards; names are not known until then. */
  isLoading: boolean;
  group: string | null;
  onGroupChange: (group: string) => void;
  onOpenCard: (cardId: string) => void;
}

/** Chapters against characters, places, or tags. Read-only; a cell opens its chapter. */
export const BoardGrid = ({cards, options, isLoading, group, onGroupChange, onOpenCard}: BoardGridProps) => {
  const groups = gridGroups(options);
  const shownGroup = group && groups.includes(group) ? group : groups[0];
  const grid = useMemo(() => (shownGroup ? buildBoardGrid(cards, options, shownGroup) : null), [cards, options, shownGroup]);

  if (isLoading) return <p className={styles.note}>Loading the grid...</p>;
  if (!grid || !shownGroup) {
    return (
      <p className={styles.note}>
        Nothing to show yet. In Planning, link characters and places to your cards and beats, or add tags. Each one becomes a column here.
      </p>
    );
  }

  return (
    <div className={styles.grid}>
      <div className={styles.groups} role='group' aria-label='Columns'>
        {groups.map((name) => (
          <button
            key={name}
            type='button'
            aria-pressed={name === shownGroup}
            className={name === shownGroup ? styles.groupChosen : undefined}
            onClick={() => onGroupChange(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <p className={styles.note}>
        A number is how many beats it is in. <strong>Card</strong> means it is on the chapter card but in no beat.
        {grid.rows.some((row) => row.cells.some((cell) => cell?.isViewpoint)) && <> <strong>POV</strong> marks the chapter’s viewpoint.</>}
        {' '}Choose a cell or a chapter to open it.
      </p>
      {/* Focusable so the keyboard can scroll it. Keyed, so another group starts at its first column. */}
      <div key={shownGroup} className={styles.scroller} role='region' aria-label={`Chapters and ${shownGroup.toLowerCase()}`} tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope='col'>Chapter</th>
              {grid.columns.map((column) => (
                <th key={column.key} scope='col'>{shownGroup === TAG_GROUP ? `#${column.label}` : column.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.rows.map(({card, number, cells}) => {
              const title = card.title.trim() || 'Untitled chapter';
              return (
                <tr key={card.id}>
                  <th scope='row'>
                    <button type='button' onClick={() => onOpenCard(card.id)}>{number}. {title}</button>
                  </th>
                  {cells.map((cell, index) => {
                    const column = grid.columns[index]!;
                    return (
                      <td key={column.key}>
                        {cell && (
                          <button
                            type='button'
                            className={cell.isViewpoint ? styles.viewpoint : undefined}
                            aria-label={`Open chapter ${number}, ${title}: ${column.label}, ${cellDescription(cell)}`}
                            title={cell.beatTitles.join('\n') || undefined}
                            onClick={() => onOpenCard(card.id)}
                          >
                            {cellText(cell)}
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
