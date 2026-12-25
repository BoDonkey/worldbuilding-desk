import styles from '../../styles/SettingsRoute.module.css';
import {useSpellCheckPreferences} from '../../hooks/useSpellCheck';

/**
 * Settings → Reading & Editor (slice 4.104): Check spelling, for this device,
 * and the words added with Add to dictionary, each removable. Desktop only.
 */
export function SpellCheckSettings() {
  const {preferences, setEnabled, removeWord} = useSpellCheckPreferences();
  if (!preferences) return null;
  return (
    <div className={styles.toggleField}>
      <label className={styles.toggleRow}>
        <input type='checkbox' checked={preferences.enabled} onChange={(e) => setEnabled(e.target.checked)} />
        Check spelling
      </label>
      <p className={styles.toggleDescription}>
        Underlines misspelled words in every editor, on this device. Names in your World Bible are never
        underlined. Right-click an underlined word for suggestions.
      </p>
      <details className={styles.spellingWords}>
        <summary>Words you added ({preferences.words.length})</summary>
        {preferences.words.length === 0 ? (
          <p className={styles.helperText}>
            None yet. Right-click an underlined word and choose Add to dictionary. Added words count in
            every project.
          </p>
        ) : (
          <ul className={styles.spellingWordList}>
            {preferences.words.map((word) => (
              <li key={word}>
                <span>{word}</span>
                <button type='button' aria-label={`Remove ${word}`} onClick={() => removeWord(word)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </details>
    </div>
  );
}
