import {useEffect, useState} from 'react';
import styles from '../../assets/components/Editor.module.css';
import {spellCheckBridge} from '../../services/spelling/spelling';

/**
 * The top row of the selection menu when the selection is one misspelled
 * word (slice 4.104): up to five suggestions from the app's checker, then
 * Add to dictionary, which saves the word for all projects. `onAdded` runs
 * once the checker has the word.
 */
export function SpellingMenuEntries({
  word,
  onReplace,
  onAdded
}: {
  word: string;
  onReplace: (suggestion: string) => void;
  onAdded: () => void;
}) {
  const [suggestions, setSuggestions] = useState<string[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    setSuggestions(null);
    const pending = spellCheckBridge()?.suggest(word) ?? Promise.resolve([]);
    pending.then(
      (found) => {
        if (!cancelled) setSuggestions(found);
      },
      () => {
        if (!cancelled) setSuggestions([]);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [word]);

  return (
    <div className={styles.spellingRow} role='group' aria-label={`Spelling of ${word}`}>
      {suggestions === null && <span className={styles.selectionHint}>Finding suggestions…</span>}
      {suggestions?.length === 0 && <span className={styles.selectionHint}>No suggestions</span>}
      {suggestions?.map((suggestion) => (
        <button key={suggestion} type='button' className={styles.spellingSuggestion} onClick={() => onReplace(suggestion)}>
          {suggestion}
        </button>
      ))}
      <button
        type='button'
        onClick={() => {
          void spellCheckBridge()?.addWord(word).then(onAdded, onAdded);
        }}
      >
        Add to dictionary
      </button>
    </div>
  );
}
