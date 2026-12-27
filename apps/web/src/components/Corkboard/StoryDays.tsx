import {useEffect, useId, useRef, useState} from 'react';
import type {ChapterCard, StoryDay} from '../../entityTypes';
import {
  addDay, addToDay, canSuggestDays, dayItems, itemLabel, itemWhen, mergeDay, moveDay, moveInDay, moveToDay,
  removeDay, removeFromDay, renameDay, suggestDays, unplacedItems, type DayItem
} from '../../services/corkboard/storyDays';
import styles from './StoryDays.module.css';

interface ChooserProps {
  /** On the button that opens it, such as "Move to day…". */
  label: string;
  /** What this one is for, when several look alike. */
  context: string;
  options: Array<{id: string; label: string}>;
  onChoose: (id: string) => void;
}

/** A button that becomes a list and a confirming button. Choosing alone does nothing, as in `BeatMoveControl`. */
const Chooser = ({label, context, options, onChoose}: ChooserProps) => {
  const [isOpen, setOpen] = useState(false);
  const [chosenId, setChosenId] = useState('');
  const selectRef = useRef<HTMLSelectElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (isOpen) selectRef.current?.focus();
    else if (wasOpenRef.current) buttonRef.current?.focus();
    wasOpenRef.current = isOpen;
  }, [isOpen]);
  if (options.length === 0) return null;
  const close = () => {
    setOpen(false);
    setChosenId('');
  };
  const verb = label.split(' ')[0];
  if (!isOpen) {
    return <button ref={buttonRef} type='button' aria-label={`${label} ${context}`} onClick={() => setOpen(true)}>{label}</button>;
  }
  return (
    <span className={styles.chooser}>
      <select ref={selectRef} aria-label={`${label} ${context}`} value={chosenId} onChange={(event) => setChosenId(event.target.value)}>
        <option value=''>Choose…</option>
        {options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
      </select>
      <button
        type='button'
        disabled={!options.some((option) => option.id === chosenId)}
        onClick={() => {
          close();
          onChoose(chosenId);
        }}
      >
        {verb}
      </button>
      <button type='button' onClick={close}>Cancel</button>
    </span>
  );
};

/** Saves when the author leaves the box or presses Enter, not at each letter. */
const DayName = ({day, position, isNew, onRename}: {day: StoryDay; position: number; isNew: boolean; onRename: (name: string) => void}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (isNew) inputRef.current?.focus();
  }, [isNew]);
  const [draft, setDraft] = useState<string | null>(null);
  const inputId = useId();
  const commit = () => {
    if (draft !== null && draft.trim() !== day.name) onRename(draft);
    setDraft(null);
  };
  return (
    <>
      <label htmlFor={inputId} className={styles.srOnly}>Name of day {position}</label>
      <input
        ref={inputRef}
        id={inputId}
        type='text'
        className={styles.name}
        value={draft ?? day.name}
        placeholder='Name this day: Tue Dec 8, or The night of the fire'
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) commit();
        }}
      />
    </>
  );
};

interface StoryDaysProps {
  cards: ChapterCard[];
  /** Null while they load. */
  days: StoryDay[] | null;
  onSave: (days: StoryDay[]) => void;
  onOpenCard: (cardId: string) => void;
  /** Told when suggestions are waiting to be kept. Must be stable. */
  onUnsavedChange: (formId: string, isUnsaved: boolean) => void;
}

/** Cards and beats by story day, in the author's order. The board is never changed from here. */
export const StoryDays = ({cards, days: savedDays, onSave, onOpenCard, onUnsavedChange}: StoryDaysProps) => {
  /** Suggestions the author is still looking over; edits go here until they are kept. */
  const [draft, setDraft] = useState<StoryDay[] | null>(null);
  const isDraft = draft !== null;
  /** The day just added, whose name gets the cursor. */
  const [newDayId, setNewDayId] = useState<string | null>(null);
  useEffect(() => {
    onUnsavedChange('story-days', isDraft);
    return () => onUnsavedChange('story-days', false);
  }, [isDraft, onUnsavedChange]);

  if (!savedDays) return <p className={styles.note}>Loading story days...</p>;
  if (cards.length === 0) return <p className={styles.note}>Add chapter cards in Planning first. They can then be put on story days here.</p>;

  const days = draft ?? savedDays;
  const change = (next: StoryDay[]) => (isDraft ? setDraft(next) : onSave(next));
  const addDayAt = (index: number) => {
    const id = crypto.randomUUID();
    setNewDayId(id);
    change(addDay(days, id, index));
  };
  const items = dayItems(cards);
  const itemById = new Map(items.map((item) => [item.id, item]));
  const visibleIds = new Set(itemById.keys());
  const unplaced = unplacedItems(cards, days);
  const nameOf = (day: StoryDay) => day.name || `Day ${days.indexOf(day) + 1}`;
  const dayOptions = (without?: StoryDay, itemId?: string) => days
    .filter((day) => day !== without && !(itemId && day.itemIds.includes(itemId)))
    .map((day) => ({id: day.id, label: nameOf(day)}));

  const describe = (item: DayItem) => (
    <div className={styles.itemText}>
      <button type='button' className={styles.open} onClick={() => onOpenCard(item.card.id)}>{itemLabel(item)}</button>
      {itemWhen(item) && <span className={styles.when}>{itemWhen(item)}</span>}
    </div>
  );

  return (
    <div className={styles.days}>
      <p className={styles.note}>
        Story days show when things happen. Put them in the order they happen; your chapters stay in the order you tell
        them. A chapter can be on more than one day.
      </p>

      {isDraft ? (
        <div className={styles.draft} role='status'>
          <span>Suggested from the start of each <strong>When</strong>. Change anything you like. Nothing is saved yet.</span>
          <span className={styles.actions}>
            <button
              type='button'
              className={styles.primary}
              onClick={() => {
                onSave(draft);
                setDraft(null);
              }}
            >
              Keep these days
            </button>
            <button type='button' onClick={() => setDraft(null)}>Discard</button>
          </span>
        </div>
      ) : canSuggestDays(cards, savedDays) && (
        <div className={styles.actions}>
          <button type='button' onClick={() => setDraft(suggestDays(cards, savedDays))}>
            {savedDays.length === 0 ? 'Suggest days from When' : 'Suggest days for the rest'}
          </button>
        </div>
      )}

      <ol className={styles.list} aria-label='Story days'>
        {days.map((day, index) => {
          const shown = day.itemIds.flatMap((id) => itemById.get(id) ?? []);
          const name = nameOf(day);
          return (
            <li key={day.id} className={styles.day}>
              <div className={styles.header}>
                <DayName day={day} position={index + 1} isNew={day.id === newDayId} onRename={(next) => change(renameDay(days, day.id, next))} />
                <div className={styles.actions}>
                  <button type='button' aria-label={`Move ${name} up`} disabled={index === 0} onClick={() => change(moveDay(days, day.id, -1))}>Up</button>
                  <button type='button' aria-label={`Move ${name} down`} disabled={index === days.length - 1} onClick={() => change(moveDay(days, day.id, 1))}>Down</button>
                  <Chooser label='Merge into…' context={name} options={dayOptions(day)} onChoose={(id) => change(mergeDay(days, day.id, id))} />
                  <button type='button' aria-label={`Remove ${name}`} onClick={() => change(removeDay(days, day.id))}>Remove</button>
                </div>
              </div>
              {shown.length === 0 ? <p className={styles.note}>Nothing on this day yet.</p> : (
                <ul className={styles.items}>
                  {shown.map((item, itemIndex) => (
                    <li key={item.id}>
                      {describe(item)}
                      <div className={styles.actions}>
                        <button type='button' aria-label={`Move ${itemLabel(item)} up`} disabled={itemIndex === 0} onClick={() => change(moveInDay(days, day.id, item.id, -1, visibleIds))}>Up</button>
                        <button type='button' aria-label={`Move ${itemLabel(item)} down`} disabled={itemIndex === shown.length - 1} onClick={() => change(moveInDay(days, day.id, item.id, 1, visibleIds))}>Down</button>
                        <Chooser label='Move to day…' context={itemLabel(item)} options={dayOptions(day)} onChoose={(id) => change(moveToDay(days, day.id, id, item.id))} />
                        <button type='button' aria-label={`Take ${itemLabel(item)} off ${name}`} onClick={() => change(removeFromDay(days, day.id, item.id))}>Take off</button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <div className={styles.actions}>
                <Chooser
                  label='Add a chapter or beat…'
                  context={`to ${name}`}
                  options={items.filter((item) => !day.itemIds.includes(item.id)).map((item) => ({id: item.id, label: itemLabel(item)}))}
                  onChoose={(id) => change(addToDay(days, day.id, id))}
                />
                <button type='button' aria-label={`New day above ${name}`} onClick={() => addDayAt(index)}>New day above</button>
                <button type='button' aria-label={`New day below ${name}`} onClick={() => addDayAt(index + 1)}>New day below</button>
              </div>
            </li>
          );
        })}
      </ol>
      <div className={styles.actions}>
        <button type='button' onClick={() => addDayAt(days.length)}>New Day</button>
      </div>

      {unplaced.length > 0 && (
        <section className={styles.day} aria-label='Not on a day'>
          <h2>Not on a day</h2>
          <ul className={styles.items}>
            {unplaced.map((item) => (
              <li key={item.id}>
                {describe(item)}
                <Chooser label='Put on a day…' context={itemLabel(item)} options={dayOptions(undefined, item.id)} onChoose={(id) => change(addToDay(days, id, item.id))} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
