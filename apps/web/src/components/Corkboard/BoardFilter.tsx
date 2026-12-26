import type {BoardFilterOption} from '../../services/corkboard/boardLinks';
import styles from './BoardLinks.module.css';

interface BoardFilterProps {
  options: BoardFilterOption[];
  chosen: string[];
  shownCount: number;
  totalCount: number;
  onChange: (keys: string[]) => void;
}

/** Narrows the chapter list to cards with every chosen character, place, or tag. */
export const BoardFilter = ({options, chosen, shownCount, totalCount, onChange}: BoardFilterProps) => {
  if (options.length === 0) return null;
  const groups = [...new Set(options.map((option) => option.group))];
  return (
    <div className={styles.filter}>
      <details>
        <summary>Filter</summary>
        <div className={styles.filterGroups}>
          {groups.map((group) => (
            <div key={group} role='group' aria-label={group}>
              <p>{group}</p>
              <div className={styles.suggestionList}>
                {options.filter((option) => option.group === group).map((option) => {
                  const isChosen = chosen.includes(option.key);
                  return (
                    <button
                      key={option.key}
                      type='button'
                      aria-pressed={isChosen}
                      aria-label={`${option.label}, ${option.cardCount} card${option.cardCount === 1 ? '' : 's'}`}
                      className={isChosen ? styles.filterChosen : undefined}
                      onClick={() => onChange(isChosen ? chosen.filter((key) => key !== option.key) : [...chosen, option.key])}
                    >
                      {option.label} <span className={styles.where}>{option.cardCount}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </details>
      <div className={styles.filterStatus}>
        <span role='status'>
          {chosen.length > 0 && `Showing ${shownCount} of ${totalCount}: ${
            options.filter((option) => chosen.includes(option.key))
              .map((option) => (option.group === 'Viewpoint' ? `${option.label}'s viewpoint` : option.label)).join(' + ')}`}
        </span>
        {chosen.length > 0 && <button type='button' onClick={() => onChange([])}>Clear filter</button>}
      </div>
    </div>
  );
};
