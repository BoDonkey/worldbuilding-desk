import {useCallback, useMemo, useState} from 'react';
import type {GuardrailIssue, KnownEntityRef} from '../services/consistency/types';
import type {ConsistencyReviewItem} from '../services/consistency/reviewReadiness';
import type {NameCorrection} from '../services/editor/nameCorrection';
import {suggestSpellings, type SpellingSuggestion} from '../services/names/nameSpelling';
import type {ConsistencyFeedback} from './useConsistencyReviewRuns';

/**
 * Unknown names that look like a misspelled record (Slice 4.126): the
 * suggestions for each, and correcting one in the open scene.
 */
export function useUnknownNameSpelling({
  knownConsistencyEntities,
  unknownGuardrailIssues,
  consistencyReviewItems,
  selectedDocumentId,
  clearUnknownSurface,
  closeReviewPopover,
  setFeedback
}: {
  knownConsistencyEntities: KnownEntityRef[];
  unknownGuardrailIssues: GuardrailIssue[];
  consistencyReviewItems: ConsistencyReviewItem[];
  selectedDocumentId: string | null;
  /** Clears the open scene's finding without remembering it, so a later slip is found again. */
  clearUnknownSurface: (surface: string) => void;
  closeReviewPopover: () => void;
  setFeedback: ConsistencyFeedback;
}) {
  const [nameCorrection, setNameCorrection] = useState<NameCorrection | null>(null);

  const spellingSuggestions = useMemo(() => {
    const suggestions: Record<string, SpellingSuggestion[]> = {};
    [...unknownGuardrailIssues, ...consistencyReviewItems.map((item) => item.issue)].forEach((issue) => {
      const surface = issue.code === 'UNKNOWN_ENTITY' ? issue.surface?.trim() : '';
      if (!surface || surface in suggestions) return;
      suggestions[surface] = suggestSpellings(surface, knownConsistencyEntities);
    });
    return suggestions;
  }, [consistencyReviewItems, knownConsistencyEntities, unknownGuardrailIssues]);

  const correctUnknownName = useCallback(
    (surface: string, replacement: string) => {
      if (!selectedDocumentId) return;
      setNameCorrection((previous) => ({
        documentId: selectedDocumentId,
        surface,
        replacement,
        token: (previous?.token ?? 0) + 1
      }));
      closeReviewPopover();
    },
    [closeReviewPopover, selectedDocumentId]
  );

  /** Called by the editor; clears the request so reopening the scene cannot repeat it. */
  const handleNameCorrected = useCallback(
    ({surface, replacement}: NameCorrection, count: number) => {
      setNameCorrection(null);
      if (count === 0) {
        setFeedback({
          tone: 'error',
          message: `Could not find "${surface}" to change in this scene. Correct it in the text instead.`
        });
        return;
      }
      clearUnknownSurface(surface);
      setFeedback({
        tone: 'success',
        message: `Changed "${surface}" to "${replacement}" in this scene (${count} ${count === 1 ? 'place' : 'places'}). Undo in the editor puts it back.`
      });
    },
    [clearUnknownSurface, setFeedback]
  );

  return {spellingSuggestions, nameCorrection, correctUnknownName, handleNameCorrected};
}
