import {useCallback, useEffect, useRef, useState} from 'react';
import type {OutlineCard} from '../services/corkboard/outlineImport';
import {useNotificationStore} from '../store/notificationStore';
import type {useWorkspaceCorkboard} from './useWorkspaceCorkboard';

const UNDO_MS = 20_000;

type Corkboard = Pick<ReturnType<typeof useWorkspaceCorkboard>, 'importCorkboardCards' | 'deleteCorkboardCards'>;

/** Adds imported cards to the board and offers Undo while the Corkboard stays open (4.111). */
export function useOutlineImport(
  projectId: string | null,
  {importCorkboardCards, deleteCorkboardCards}: Corkboard,
  onImported: (firstCardId: string) => void
) {
  const [isOpen, setOpen] = useState(false);
  const toastIdRef = useRef<string | null>(null);

  // Undo acts on this board, so it goes when the board does.
  useEffect(() => () => {
    if (toastIdRef.current) useNotificationStore.getState().dismissToast(toastIdRef.current);
    toastIdRef.current = null;
    setOpen(false);
  }, [projectId]);

  const importOutline = useCallback((cards: OutlineCard[]) => {
    const ids = importCorkboardCards(cards);
    setOpen(false);
    if (ids.length === 0) return;
    onImported(ids[0]!);
    const beats = cards.reduce((total, card) => total + card.beats.length, 0);
    toastIdRef.current = useNotificationStore.getState().pushToast({
      message: `Added ${ids.length} card${ids.length === 1 ? '' : 's'} and ${beats} beat${beats === 1 ? '' : 's'}.`,
      durationMs: UNDO_MS,
      action: {label: 'Undo', onSelect: () => deleteCorkboardCards(ids)}
    });
  }, [deleteCorkboardCards, importCorkboardCards, onImported]);

  return {
    isOutlineImportOpen: isOpen,
    openOutlineImport: useCallback(() => setOpen(true), []),
    closeOutlineImport: useCallback(() => setOpen(false), []),
    importOutline
  };
}
