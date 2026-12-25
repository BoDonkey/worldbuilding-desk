import {useCallback, useEffect, useRef, useState} from 'react';
import type {ChapterCard} from '../entityTypes';
import type {useWorkspaceCorkboard} from './useWorkspaceCorkboard';

interface BeatMove {
  plotPointId: string;
  fromCardId: string;
  /** Where the beat sat before the move, so Undo can put it back. */
  fromIndex: number;
  toCardId: string;
  undone: boolean;
}

/** The last move, described from the current board. */
export interface BeatMoveSummary {
  beatTitle: string;
  /** The card the beat is on now. */
  card: ChapterCard;
  cardNumber: number;
  undone: boolean;
}

/**
 * Moving a beat to another card, with one step of Undo (4.109). The beat leaves
 * the list it was moved from, so focus goes to the notice that says where it
 * went; attach `noticeRef` to that notice's region.
 */
export function useBeatMove(
  cards: ChapterCard[],
  movePlotPointToCard: ReturnType<typeof useWorkspaceCorkboard>['moveCorkboardPlotPointToCard']
) {
  const [lastMove, setLastMove] = useState<BeatMove | null>(null);
  const noticeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (lastMove) noticeRef.current?.querySelector('button')?.focus({preventScroll: true});
  }, [lastMove]);

  const moveBeat = useCallback((fromCardId: string, plotPointId: string, toCardId: string) => {
    const fromIndex = cards.find((card) => card.id === fromCardId)
      ?.plotPoints.findIndex((point) => point.id === plotPointId) ?? -1;
    if (fromIndex < 0) return;
    movePlotPointToCard(fromCardId, plotPointId, toCardId);
    setLastMove({plotPointId, fromCardId, fromIndex, toCardId, undone: false});
  }, [cards, movePlotPointToCard]);

  const undoMove = useCallback(() => {
    if (!lastMove || lastMove.undone) return;
    movePlotPointToCard(lastMove.toCardId, lastMove.plotPointId, lastMove.fromCardId, lastMove.fromIndex);
    setLastMove({...lastMove, undone: true});
  }, [lastMove, movePlotPointToCard]);

  /** Focus stays on the (now empty) region, so it is not dropped behind a dialog. */
  const dismissMove = useCallback(() => {
    setLastMove(null);
    noticeRef.current?.focus({preventScroll: true});
  }, []);

  const clearMove = useCallback(() => setLastMove(null), []);

  return {noticeRef, moveSummary: summarize(lastMove, cards), moveBeat, undoMove, dismissMove, clearMove};
}

/** Null once the move no longer describes the board: the beat or either card is gone, or it moved again. */
function summarize(move: BeatMove | null, cards: ChapterCard[]): BeatMoveSummary | null {
  if (!move || !cards.some((card) => card.id === move.fromCardId)) return null;
  const index = cards.findIndex((card) => card.id === (move.undone ? move.fromCardId : move.toCardId));
  const card = cards[index];
  const beat = card?.plotPoints.find((point) => point.id === move.plotPointId);
  return card && beat ? {beatTitle: beat.title.trim(), card, cardNumber: index + 1, undone: move.undone} : null;
}
