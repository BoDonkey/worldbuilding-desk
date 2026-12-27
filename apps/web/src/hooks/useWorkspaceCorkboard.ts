import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import type {ChapterCard, ChapterCardStatus, PlotPoint} from '../entityTypes';
import {
  getChapterCardsByProjectId,
  saveChapterCards
} from '../services/storage';
import {pushAppToast} from '../store/notificationStore';
import type {OutlineCard} from '../services/corkboard/outlineImport';

export type CorkboardSaveStatus = 'idle' | 'loading' | 'saving' | 'saved' | 'error';

const DEFAULT_CARD_STATUS: ChapterCardStatus = 'planned';

const sortCards = (cards: ChapterCard[]): ChapterCard[] =>
  [...cards].sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);

const sortPlotPoints = (plotPoints: PlotPoint[]): PlotPoint[] =>
  [...plotPoints].sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);

const normalizeCardOrders = (cards: ChapterCard[]): ChapterCard[] =>
  sortCards(cards).map((card, index) => ({
    ...card,
    order: index,
    plotPoints: sortPlotPoints(card.plotPoints).map((plotPoint, plotIndex) => ({
      ...plotPoint,
      order: plotIndex
    }))
  }));

export function useWorkspaceCorkboard(projectId: string | null) {
  const [cards, setCards] = useState<ChapterCard[]>([]);
  const [status, setStatus] = useState<CorkboardSaveStatus>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [isHydrated, setHydrated] = useState(false);
  const [isDirty, setDirty] = useState(false);
  const deletedIdsRef = useRef<Set<string>>(new Set());
  /** Edits not stored yet, for writing when the screen closes or the project changes. */
  const unsavedRef = useRef<{cards: ChapterCard[]; deletions: string[]} | null>(null);

  // Declared first, so it runs before the load below resets the board.
  useEffect(() => () => {
    const unsaved = unsavedRef.current;
    unsavedRef.current = null;
    if (!unsaved) return;
    saveChapterCards(normalizeCardOrders(unsaved.cards), unsaved.deletions).catch(() => {
      pushAppToast({tone: 'error', message: 'Your last Corkboard changes could not be saved.'});
    });
  }, [projectId]);

  useEffect(() => {
    if (!projectId) {
      setCards([]);
      setStatus('idle');
      setLastSavedAt(null);
      setHydrated(false);
      setDirty(false);
      deletedIdsRef.current = new Set();
      return;
    }

    let cancelled = false;
    setHydrated(false);
    setStatus('loading');
    getChapterCardsByProjectId(projectId)
      .then((loadedCards) => {
        if (cancelled) return;
        const normalized = normalizeCardOrders(loadedCards);
        setCards(normalized);
        setLastSavedAt(
          normalized.reduce<number | null>(
            (latest, card) => (latest === null || card.updatedAt > latest ? card.updatedAt : latest),
            null
          )
        );
        setHydrated(true);
        setDirty(false);
        deletedIdsRef.current = new Set();
        setStatus('saved');
      })
      .catch(() => {
        if (cancelled) return;
        setCards([]);
        setHydrated(true);
        setDirty(false);
        deletedIdsRef.current = new Set();
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  useEffect(() => {
    if (!projectId || !isHydrated || !isDirty) {
      unsavedRef.current = null;
      return;
    }

    // Set once a newer edit replaces this one; that edit has its own save coming.
    let superseded = false;
    unsavedRef.current = {cards, deletions: Array.from(deletedIdsRef.current)};
    setStatus('saving');
    const timeoutId = window.setTimeout(() => {
      const cardsToSave = normalizeCardOrders(cards);
      const deletions = Array.from(deletedIdsRef.current);
      saveChapterCards(cardsToSave, deletions)
        .then(() => {
          deletions.forEach((id) => deletedIdsRef.current.delete(id));
          if (superseded) return;
          unsavedRef.current = null;
          setCards(cardsToSave);
          setDirty(false);
          setLastSavedAt(Date.now());
          setStatus('saved');
        })
        .catch(() => {
          if (!superseded) setStatus('error');
        });
    }, 500);

    return () => {
      superseded = true;
      window.clearTimeout(timeoutId);
    };
  }, [cards, isDirty, isHydrated, projectId]);

  const updateCards = useCallback((updater: (prev: ChapterCard[]) => ChapterCard[]) => {
    setCards((prev) => normalizeCardOrders(updater(prev)));
    setDirty(true);
  }, []);

  /**
   * Adds a card and returns its id: at the end, or right above or below another
   * card (4.122). Planning proposals pass a title and summary (4.86).
   */
  const createCard = useCallback((
    initial?: {title?: string; summary?: string},
    beside?: {cardId: string; side: 'above' | 'below'}
  ): string | undefined => {
    if (!projectId) return undefined;
    const now = Date.now();
    const id = crypto.randomUUID();
    updateCards((prev) => {
      const card: ChapterCard = {
        id,
        projectId,
        title: initial?.title ?? '',
        summary: initial?.summary ?? '',
        status: DEFAULT_CARD_STATUS,
        order: prev.length,
        plotPoints: [],
        createdAt: now,
        updatedAt: now
      };
      const besideIndex = beside ? prev.findIndex((entry) => entry.id === beside.cardId) : -1;
      const at = besideIndex < 0 ? prev.length : besideIndex + (beside?.side === 'below' ? 1 : 0);
      // Renumbered for the same reason as in `moveCard`.
      return [...prev.slice(0, at), card, ...prev.slice(at)].map((entry, order) => ({...entry, order}));
    });
    return id;
  }, [projectId, updateCards]);

  /** Appends the cards of an imported outline, with their beats, in one edit. Returns their ids. */
  const importCards = useCallback((outline: OutlineCard[]): string[] => {
    if (!projectId || outline.length === 0) return [];
    const now = Date.now();
    const imported = outline.map((entry): ChapterCard => {
      const id = crypto.randomUUID();
      return {
        id,
        projectId,
        title: entry.title,
        when: entry.when,
        tags: entry.tags,
        summary: entry.summary,
        status: entry.status,
        order: 0,
        plotPoints: entry.beats.map((beat, order) => ({
          id: crypto.randomUUID(), chapterCardId: id, title: beat.title, when: beat.when, tags: beat.tags, notes: beat.notes, order, createdAt: now, updatedAt: now
        })),
        createdAt: now,
        updatedAt: now
      };
    });
    updateCards((prev) => [...prev, ...imported.map((card, index) => ({...card, order: prev.length + index}))]);
    return imported.map((card) => card.id);
  }, [projectId, updateCards]);

  const updateCard = useCallback(
    async (
      cardId: string,
      patch: Partial<Pick<ChapterCard, 'title' | 'when' | 'summary' | 'status' | 'sceneIds' | 'targetWords' | 'viewpointEntityId' | 'entityIds' | 'tags'>>,
      options?: {persistImmediately?: boolean}
    ) => {
      if (options?.persistImmediately) {
        const current = cards.find((card) => card.id === cardId);
        if (!current) throw new Error('Chapter card no longer exists.');
        const updated = {...current, ...patch, updatedAt: Date.now()};
        try {
          // With edits waiting for autosave, write the whole board: this card alone
          // could store one half of a beat's move to another card.
          await saveChapterCards(isDirty
            ? normalizeCardOrders(cards.map((card) => (card.id === cardId ? updated : card)))
            : [updated]);
          setCards((prev) => normalizeCardOrders(prev.map((card) =>
            card.id === cardId ? updated : card
          )));
          setLastSavedAt(updated.updatedAt);
          setStatus('saved');
          return;
        } catch (error) {
          setStatus('error');
          throw error;
        }
      }
      updateCards((prev) =>
        prev.map((card) =>
          card.id === cardId ? {...card, ...patch, updatedAt: Date.now()} : card
        )
      );
    },
    [cards, isDirty, updateCards]
  );

  const deleteCards = useCallback(
    (cardIds: string[]) => {
      cardIds.forEach((id) => deletedIdsRef.current.add(id));
      updateCards((prev) => prev.filter((card) => !cardIds.includes(card.id)));
    },
    [updateCards]
  );
  const deleteCard = useCallback((cardId: string) => deleteCards([cardId]), [deleteCards]);

  const moveCard = useCallback(
    (cardId: string, direction: -1 | 1) => {
      updateCards((prev) => {
        const next = [...prev];
        const index = next.findIndex((card) => card.id === cardId);
        const targetIndex = index + direction;
        if (index < 0 || targetIndex < 0 || targetIndex >= next.length) {
          return prev;
        }
        const [card] = next.splice(index, 1);
        next.splice(targetIndex, 0, {...card, updatedAt: Date.now()});
        // Renumber here: normalizing sorts by `order`, which would undo the move.
        return next.map((entry, order) => ({...entry, order}));
      });
    },
    [updateCards]
  );

  const addPlotPoint = useCallback(
    (
      cardId: string,
      initial?: Partial<Pick<PlotPoint, 'title' | 'when' | 'notes' | 'entityIds' | 'tags'>>
    ) => {
      const now = Date.now();
      updateCards((prev) =>
        prev.map((card) =>
          card.id === cardId
            ? {
                ...card,
                updatedAt: now,
                plotPoints: [
                  ...card.plotPoints,
                  {
                    id: crypto.randomUUID(),
                    chapterCardId: cardId,
                    title: initial?.title ?? '',
                    when: initial?.when,
                    notes: initial?.notes ?? '',
                    entityIds: initial?.entityIds,
                    tags: initial?.tags,
                    order: card.plotPoints.length,
                    createdAt: now,
                    updatedAt: now
                  }
                ]
              }
            : card
        )
      );
    },
    [updateCards]
  );

  const updatePlotPoint = useCallback(
    (
      cardId: string,
      plotPointId: string,
      patch: Partial<Pick<PlotPoint, 'title' | 'when' | 'notes' | 'entityIds' | 'tags'>>
    ) => {
      updateCards((prev) =>
        prev.map((card) =>
          card.id === cardId
            ? {
                ...card,
                updatedAt: Date.now(),
                plotPoints: card.plotPoints.map((plotPoint) =>
                  plotPoint.id === plotPointId
                    ? {...plotPoint, ...patch, updatedAt: Date.now()}
                    : plotPoint
                )
              }
            : card
        )
      );
    },
    [updateCards]
  );

  const deletePlotPoint = useCallback(
    (cardId: string, plotPointId: string) => {
      updateCards((prev) =>
        prev.map((card) =>
          card.id === cardId
            ? {
                ...card,
                updatedAt: Date.now(),
                plotPoints: card.plotPoints.filter((plotPoint) => plotPoint.id !== plotPointId)
              }
            : card
        )
      );
    },
    [updateCards]
  );

  const movePlotPoint = useCallback(
    (cardId: string, plotPointId: string, direction: -1 | 1) => {
      updateCards((prev) =>
        prev.map((card) => {
          if (card.id !== cardId) return card;
          const plotPoints = [...card.plotPoints];
          const index = plotPoints.findIndex((plotPoint) => plotPoint.id === plotPointId);
          const targetIndex = index + direction;
          if (index < 0 || targetIndex < 0 || targetIndex >= plotPoints.length) {
            return card;
          }
          const [plotPoint] = plotPoints.splice(index, 1);
          plotPoints.splice(targetIndex, 0, {...plotPoint, updatedAt: Date.now()});
          return {
            ...card,
            updatedAt: Date.now(),
            // Renumbered for the same reason as cards in `moveCard`.
            plotPoints: plotPoints.map((entry, order) => ({...entry, order}))
          };
        })
      );
    },
    [updateCards]
  );

  /** Moves a plot point to another card: to its end, or to `toIndex` when undoing a move. */
  const movePlotPointToCard = useCallback(
    (fromCardId: string, plotPointId: string, toCardId: string, toIndex?: number) => {
      updateCards((prev) => {
        const moving = prev
          .find((card) => card.id === fromCardId)
          ?.plotPoints.find((plotPoint) => plotPoint.id === plotPointId);
        if (!moving || fromCardId === toCardId || !prev.some((card) => card.id === toCardId)) {
          return prev;
        }
        const now = Date.now();
        return prev.map((card) => {
          if (card.id !== fromCardId && card.id !== toCardId) return card;
          const plotPoints = card.plotPoints.filter((plotPoint) => plotPoint.id !== plotPointId);
          if (card.id === toCardId) {
            plotPoints.splice(toIndex ?? plotPoints.length, 0, {...moving, chapterCardId: toCardId, updatedAt: now});
          }
          return {
            ...card,
            updatedAt: now,
            // Renumbered for the same reason as cards in `moveCard`.
            plotPoints: plotPoints.map((entry, order) => ({...entry, order}))
          };
        });
      });
    },
    [updateCards]
  );

  const totalPlotPoints = useMemo(
    () => cards.reduce((count, card) => count + card.plotPoints.length, 0),
    [cards]
  );

  return {
    corkboardCards: cards,
    corkboardStatus: status,
    corkboardLastSavedAt: lastSavedAt,
    corkboardPlotPointCount: totalPlotPoints,
    createCorkboardCard: createCard,
    updateCorkboardCard: updateCard,
    deleteCorkboardCard: deleteCard,
    deleteCorkboardCards: deleteCards,
    importCorkboardCards: importCards,
    moveCorkboardCard: moveCard,
    addCorkboardPlotPoint: addPlotPoint,
    updateCorkboardPlotPoint: updatePlotPoint,
    deleteCorkboardPlotPoint: deletePlotPoint,
    moveCorkboardPlotPoint: movePlotPoint,
    moveCorkboardPlotPointToCard: movePlotPointToCard
  };
}
