import {useEffect, useId, useRef, useState} from 'react';
import type {FormEvent, ReactNode} from 'react';
import type {ChapterCard, PlotPoint} from '../../entityTypes';
import {beatFromForm, useBeatForm, type BeatFields} from '../../hooks/useBeatForm';
import {beatMatchesFilter, linksOf, type BoardRecord} from '../../services/corkboard/boardLinks';
import {WHEN_MAX_CHARS} from '../../services/corkboard/storyTime';
import {BeatMoveControl} from './BeatMove';
import {LinkChips, LinksField} from './BoardLinks';
import styles from '../../styles/CorkboardRoute.module.css';

interface BeatFormProps {
  /** The beat being edited; none for a new one. */
  point?: PlotPoint;
  records: BoardRecord[] | null;
  knownTags: string[];
  onSave: (beat: BeatFields) => void;
  onClose: () => void;
  onUnsavedChange: (formId: string, isUnsaved: boolean) => void;
}

/** Opens where the beat is, or will be, with the cursor in its title. */
const BeatForm = ({point, records, knownTags, onSave, onClose, onUnsavedChange}: BeatFormProps) => {
  const {values, isUnsaved, change, changeLinks} = useBeatForm(point);
  const formId = useId();
  const titleRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => titleRef.current?.focus(), []);
  useEffect(() => {
    onUnsavedChange(formId, isUnsaved);
    return () => onUnsavedChange(formId, false);
  }, [formId, isUnsaved, onUnsavedChange]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const beat = beatFromForm(values, records, knownTags);
    if (beat) onSave(beat);
  };

  return (
    <form className={styles.beatEditor} aria-label={point ? `Edit ${point.title || 'untitled beat'}` : 'New beat'} onSubmit={handleSubmit}>
      <label className={styles.field}>
        Beat title
        <input
          ref={titleRef}
          type='text'
          value={values.title}
          onChange={(event) => change({title: event.target.value})}
          placeholder='Turning point, reveal, reversal...'
        />
      </label>
      <label className={styles.field}>
        When (optional)
        <input
          type='text'
          value={values.when}
          maxLength={WHEN_MAX_CHARS}
          onChange={(event) => change({when: event.target.value})}
          placeholder='5 p.m., that night, ten years earlier...'
        />
      </label>
      <label className={styles.field}>
        Notes
        <textarea
          value={values.notes}
          onChange={(event) => change({notes: event.target.value})}
          placeholder='What happens, why it matters, or what to remember while drafting.'
        />
      </label>
      <LinksField
        label='Characters, places, and tags (optional)'
        links={values.links}
        records={records}
        knownTags={knownTags}
        draft={values.linkDraft}
        onDraftChange={(linkDraft) => change({linkDraft})}
        onChange={changeLinks}
      />
      <div className={styles.actionRow}>
        <button type='submit' disabled={!values.title.trim()}>{point ? 'Save Beat' : 'Add Beat'}</button>
        <button type='button' onClick={onClose}>{point || isUnsaved ? 'Cancel' : 'Close'}</button>
      </div>
    </form>
  );
};

/** Whether a form is open, returning focus to the button that opened it. */
function useOpenForm() {
  const [isOpen, setOpen] = useState(false);
  const openButtonRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (!isOpen && wasOpenRef.current) openButtonRef.current?.focus();
    wasOpenRef.current = isOpen;
  }, [isOpen]);
  return {isOpen, open: () => setOpen(true), close: () => setOpen(false), openButtonRef};
}

interface CardBeatsProps {
  card: ChapterCard;
  cards: ChapterCard[];
  records: BoardRecord[] | null;
  knownTags: string[];
  /** What the board is filtered by, to point out matching beats. */
  filterKeys: string[];
  onAdd: (beat: BeatFields) => void;
  onUpdate: (beatId: string, beat: BeatFields) => void;
  onMove: (beatId: string, direction: -1 | 1) => void;
  onMoveToCard: (beatId: string, toCardId: string) => void;
  onDelete: (point: PlotPoint) => void;
  /** Told when an open form gains or loses unsaved changes. Must be stable. */
  onUnsavedChange: (formId: string, isUnsaved: boolean) => void;
  /** Says where a moved beat went. */
  children?: ReactNode;
}

type BeatItemProps = Omit<CardBeatsProps, 'onAdd' | 'children'> & {point: PlotPoint; index: number};

const BeatItem = ({
  point, index, card, cards, records, knownTags, filterKeys, onUpdate, onMove, onMoveToCard, onDelete, onUnsavedChange
}: BeatItemProps) => {
  const {isOpen, open, close, openButtonRef} = useOpenForm();
  const label = (
    <>
      <span className={styles.orderChip}>Beat {index + 1}</span>
      {beatMatchesFilter(point, filterKeys) && <span className={styles.status}> Matches the filter</span>}
    </>
  );
  if (isOpen) {
    return (
      <li className={`${styles.beatItem} ${styles.beatItemEditing}`}>
        <div>{label}</div>
        <BeatForm
          point={point}
          records={records}
          knownTags={knownTags}
          onSave={(beat) => {
            onUpdate(point.id, beat);
            close();
          }}
          onClose={close}
          onUnsavedChange={onUnsavedChange}
        />
      </li>
    );
  }
  return (
    <li className={styles.beatItem}>
      <div className={styles.beatTop}>
        <div>
          {label}
          <div className={styles.beatTitle}>{point.title || 'Untitled beat'}</div>
          {point.when?.trim() && <div className={styles.when}>{point.when}</div>}
          {point.notes && <div className={styles.beatNotes}>{point.notes}</div>}
          <LinkChips links={linksOf(point)} records={records} />
        </div>
        <div className={styles.beatActions}>
          <button type='button' onClick={() => onMove(point.id, -1)} disabled={index === 0}>Up</button>
          <button type='button' onClick={() => onMove(point.id, 1)} disabled={index === card.plotPoints.length - 1}>
            Down
          </button>
          <BeatMoveControl cards={cards} currentCardId={card.id} onMove={(toCardId) => onMoveToCard(point.id, toCardId)} />
          <button ref={openButtonRef} type='button' onClick={open}>Edit</button>
          <button type='button' onClick={() => onDelete(point)}>Delete</button>
        </div>
      </div>
    </li>
  );
};

/**
 * A card's beats (Slice 4.121). Edit opens the form in the beat's own place,
 * and several can be open at once; a new beat is written at the end of the
 * list, where it will land. Give it the card's id as `key`.
 */
export const CardBeats = ({onAdd, children, ...props}: CardBeatsProps) => {
  const {card, records, knownTags} = props;
  const {isOpen, open, close, openButtonRef} = useOpenForm();
  /** A fresh form after each added beat, ready for the next. */
  const [addedCount, setAddedCount] = useState(0);
  return (
    <section className={styles.beatSection}>
      <div className={styles.panelHeader}>
        <h2 className={styles.panelTitle}>Beats</h2>
        <span className={styles.countChip}>{card.plotPoints.length}</span>
      </div>
      {card.plotPoints.length === 0 ? (
        <p className={styles.emptyState}>No beats yet.</p>
      ) : (
        <ul className={styles.beatList}>
          {card.plotPoints.map((point, index) => <BeatItem key={point.id} {...props} point={point} index={index} />)}
        </ul>
      )}
      {children}
      {isOpen ? (
        <BeatForm
          key={addedCount}
          records={records}
          knownTags={knownTags}
          onSave={(beat) => {
            onAdd(beat);
            setAddedCount((count) => count + 1);
          }}
          onClose={close}
          onUnsavedChange={props.onUnsavedChange}
        />
      ) : (
        <div className={styles.actionRow}>
          <button ref={openButtonRef} type='button' onClick={open}>New Beat</button>
        </div>
      )}
    </section>
  );
};
