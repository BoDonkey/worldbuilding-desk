import {useEffect, useId, useRef, useState} from 'react';
import type {RefObject} from 'react';
import type {ChapterCard} from '../../entityTypes';
import type {BeatMoveSummary} from '../../hooks/useBeatMove';
import styles from './BeatMove.module.css';

const cardTitle = (card: ChapterCard) => card.title.trim() || 'Untitled chapter';

interface BeatMoveControlProps {
  cards: ChapterCard[];
  currentCardId: string;
  buttonClassName?: string;
  onMove: (toCardId: string) => void;
}

/**
 * Move to card…, for one beat. Choosing a card and moving are separate steps,
 * because arrowing through a closed select can change its value.
 */
export const BeatMoveControl = ({cards, currentCardId, buttonClassName, onMove}: BeatMoveControlProps) => {
  const [isOpen, setOpen] = useState(false);
  const [targetId, setTargetId] = useState('');
  const selectId = useId();
  const selectRef = useRef<HTMLSelectElement | null>(null);
  const openButtonRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen) selectRef.current?.focus();
    else if (wasOpenRef.current) openButtonRef.current?.focus();
    wasOpenRef.current = isOpen;
  }, [isOpen]);

  if (cards.length < 2) return null;

  const close = () => {
    setOpen(false);
    setTargetId('');
  };

  if (!isOpen) {
    return (
      <button ref={openButtonRef} type='button' className={buttonClassName} onClick={() => setOpen(true)}>
        Move to card…
      </button>
    );
  }

  return (
    <div className={styles.chooser}>
      <label htmlFor={selectId} className={styles.chooserLabel}>Move to</label>
      <select
        id={selectId}
        ref={selectRef}
        className={styles.chooserSelect}
        value={targetId}
        onChange={(event) => setTargetId(event.target.value)}
      >
        <option value=''>Choose a card</option>
        {cards.map((card, index) => card.id === currentCardId ? null : (
          <option key={card.id} value={card.id}>{index + 1}. {cardTitle(card)}</option>
        ))}
      </select>
      <button
        type='button'
        className={buttonClassName}
        disabled={!cards.some((card) => card.id === targetId)}
        onClick={() => {
          close();
          onMove(targetId);
        }}
      >
        Move
      </button>
      <button type='button' className={buttonClassName} onClick={close}>Cancel</button>
    </div>
  );
};

interface BeatMoveNoticeProps {
  regionRef: RefObject<HTMLDivElement | null>;
  summary: BeatMoveSummary | null;
  /** What this surface calls a beat. */
  untitledLabel: string;
  buttonClassName?: string;
  onUndo: () => void;
  onDismiss: () => void;
}

/** Says where a moved beat went. The region stays mounted so the change is announced. */
export const BeatMoveNotice = ({
  regionRef, summary, untitledLabel, buttonClassName, onUndo, onDismiss
}: BeatMoveNoticeProps) => (
  <div ref={regionRef} role='status' tabIndex={-1} className={styles.region}>
    {summary && (
      <div className={styles.notice}>
        <span className={styles.message}>
          {summary.beatTitle ? `“${summary.beatTitle}”` : untitledLabel}{' '}
          {summary.undone ? 'is back on' : 'moved to'} card {summary.cardNumber}, {cardTitle(summary.card)}.
        </span>
        {!summary.undone && (
          <button type='button' className={buttonClassName} onClick={onUndo}>Undo</button>
        )}
        <button type='button' className={buttonClassName} onClick={onDismiss}>Dismiss</button>
      </div>
    )}
  </div>
);
