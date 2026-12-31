import type {useWorkspaceConsistency} from '../../hooks/useWorkspaceConsistency';
import styles from './WorkspaceReview.module.css';

/**
 * "Did you mean Kaelen?" for an unknown name spelled almost like a record's
 * (Slice 4.126): correct it in the open scene, or keep the spelling as an
 * alias. A different name is handled by the usual add and ignore actions.
 */
export function NameSpellingSuggestions({
  surface,
  consistency,
  isSceneOpen
}: {
  surface: string;
  consistency: Pick<
    ReturnType<typeof useWorkspaceConsistency>,
    'spellingSuggestions' | 'correctUnknownName' | 'linkUnknownEntity' | 'linkingUnknown'
  >;
  /** A name can only be corrected in the scene that is open in the editor. */
  isSceneOpen: boolean;
}) {
  const suggestions = consistency.spellingSuggestions[surface] ?? [];
  if (suggestions.length === 0) return null;
  return (
    <div className={styles.canonicalCaptureHint} role='group' aria-label={`Spelling of ${surface}`}>
      {suggestions.map(({recordId, recordName, correction}) => (
        <div key={recordId} className={styles.spellingSuggestion}>
          <strong>
            Did you mean {correction}?{correction !== recordName ? ` (${recordName})` : ''}
          </strong>
          <div className={styles.reviewActionRow}>
            {isSceneOpen && (
              <button type='button' onClick={() => consistency.correctUnknownName(surface, correction)}>
                Change to {correction}
              </button>
            )}
            <button
              type='button'
              onClick={() => void consistency.linkUnknownEntity(surface, `entity:${recordId}`)}
              disabled={consistency.linkingUnknown === surface}
            >
              Keep as an alias of {recordName}
            </button>
          </div>
        </div>
      ))}
      <span>
        {isSceneOpen
          ? 'Changing it corrects every use in this scene. '
          : 'Choose Show context to correct it in its scene. '}
        If it is a different name, add it or choose Always ignore.
      </span>
    </div>
  );
}
