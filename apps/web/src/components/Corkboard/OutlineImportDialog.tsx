import {useMemo, useRef, useState} from 'react';
import type {ChangeEvent} from 'react';
import type {ChapterCard} from '../../entityTypes';
import {useEscapeToClose} from '../../hooks/useEscapeToClose';
import {useFocusTrap} from '../../hooks/useFocusTrap';
import {OUTLINE_LIMITS, parseOutline, type OutlineCard} from '../../services/corkboard/outlineImport';
import {describeError} from '../../services/errors';
import {parseLoreImport} from '../../services/lore/loreImport';
import styles from './OutlineImportDialog.module.css';

const EXAMPLE = `## Chapter 1: The Salt Door
Status: Draft

Summary: Sera reaches the vault too late.

- The door is open: Someone has been here first.
- A second key: She doesn't tell Tam.`;

const STATUS_LABELS = {planned: 'Planned', draft: 'Draft', written: 'Written'} as const;

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
const beatCount = (cards: OutlineCard[]) => cards.reduce((total, card) => total + card.beats.length, 0);
const titleKey = (title: string) => title.trim().toLowerCase();

interface OutlineImportDialogProps {
  existingCards: ChapterCard[];
  onImport: (cards: OutlineCard[]) => void;
  onClose: () => void;
}

/** Paste or open an outline, check the cards it makes, and add the chosen ones to the board. */
export const OutlineImportDialog = ({existingCards, onImport, onClose}: OutlineImportDialogProps) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [chosenLevel, setChosenLevel] = useState<number | undefined>();
  /** Cards the author switched on or off, by position; the rest follow the default below. */
  const [choices, setChoices] = useState<Record<number, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  useEscapeToClose(onClose, true);
  useFocusTrap(dialogRef, true);

  const outline = useMemo(() => parseOutline(text, chosenLevel), [chosenLevel, text]);
  const onBoard = useMemo(() => new Set(existingCards.map((card) => titleKey(card.title)).filter(Boolean)), [existingCards]);
  const isDuplicate = (card: OutlineCard) => onBoard.has(titleKey(card.title));
  const isChosen = (card: OutlineCard, index: number) => choices[index] ?? !isDuplicate(card);
  const chosen = outline.cards.filter(isChosen);

  const changeText = (value: string) => {
    if (value.length > OUTLINE_LIMITS.characters) {
      setError('That outline is too long to import at once. Split it into smaller parts.');
      return;
    }
    setError(null);
    setText(value);
    setChosenLevel(undefined);
    setChoices({});
  };

  const openFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Cleared so the same file can be opened again after editing it.
    event.target.value = '';
    if (!file) return;
    try {
      changeText((await parseLoreImport(file)).content);
    } catch (reason) {
      setError(describeError(reason, 'Could not read this file.'));
    }
  };

  return (
    <div className={styles.overlay} role='presentation'>
      <div ref={dialogRef} role='dialog' aria-modal='true' aria-labelledby='outline-import-title' className={styles.card}>
        <h2 id='outline-import-title' className={styles.title}>Import outline</h2>
        <p className={styles.copy}>
          Each chapter heading becomes a card, and the points under it become its beats. New cards go after
          the ones you have; nothing on the board changes.
        </p>
        <div className={styles.scroll}>
          <label className={styles.field}>
            Outline
            <textarea
              value={text}
              onChange={(event) => changeText(event.target.value)}
              placeholder={EXAMPLE}
              spellCheck={false}
            />
          </label>
          <div className={styles.row}>
            <button type='button' onClick={() => fileInputRef.current?.click()}>Open a file…</button>
            <span className={styles.hint}>Word, Markdown, or plain text</span>
            <input ref={fileInputRef} type='file' hidden aria-label='Outline file'
              accept='.docx,.txt,.md,.markdown,text/plain,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document'
              onChange={(event) => void openFile(event)} />
          </div>
          <details className={styles.help}>
            <summary>How the outline is read</summary>
            <ul>
              <li><strong>Summary:</strong>, <strong>Status:</strong>, <strong>When:</strong>, and <strong>Tags:</strong> fill the card. Without a Summary, the first paragraph is used.</li>
              <li>A beat is a bullet (“Title: notes”), a title with its notes on the next line, or a smaller heading. A <strong>When:</strong> line inside a beat says when it happens, and <strong>Tags:</strong> takes a list with commas.</li>
              <li>Lines starting <strong>Scene:</strong>, <strong>Missing:</strong>, <strong>To do:</strong>, or <strong>Open question:</strong>, and tables, are left out and listed.</li>
            </ul>
          </details>
          {error && <p className={styles.error} role='alert'>{error}</p>}

          {outline.levels.length > 1 && (
            <label className={styles.levelField}>
              Chapters are
              <select
                value={outline.level ?? ''}
                onChange={(event) => {
                  setChosenLevel(Number(event.target.value));
                  setChoices({});
                }}
              >
                {outline.levels.map(({level, count}) => (
                  <option key={level} value={level}>Heading {level} ({count} found)</option>
                ))}
              </select>
            </label>
          )}

          <p className={styles.summary} role='status'>
            {!text.trim()
              ? ''
              : outline.cards.length === 0
                ? 'No chapters found. Put each chapter title on its own line as a heading, such as “## Chapter 1: Arrival”.'
                : `Found ${plural(outline.cards.length, 'card')} and ${plural(beatCount(outline.cards), 'beat')}.`}
          </p>
          {outline.cards.length === OUTLINE_LIMITS.cards && (
            <p className={styles.copy}>Only the first {OUTLINE_LIMITS.cards} cards are shown.</p>
          )}

          {outline.cards.length > 0 && (
            <ul className={styles.list} aria-label='Cards to import'>
              {outline.cards.map((card, index) => (
                <li key={index} className={styles.item}>
                  <label className={styles.itemHeader}>
                    <input
                      type='checkbox'
                      checked={isChosen(card, index)}
                      onChange={(event) => setChoices((current) => ({...current, [index]: event.target.checked}))}
                    />
                    <span className={styles.itemTitle}>{card.title}</span>
                    <span className={styles.hint}>
                      {STATUS_LABELS[card.status]} · {plural(card.beats.length, 'beat')}
                      {isDuplicate(card) && ' · A card with this title is already on the board'}
                    </span>
                  </label>
                  <details className={styles.preview}>
                    <summary>Preview<span className={styles.srOnly}> {card.title}</span></summary>
                    {card.when && <p>When: {card.when}</p>}
                    {card.tags && <p>Tags: {card.tags.join(', ')}</p>}
                    <p>{card.summary || 'No summary.'}</p>
                    {card.beats.length > 0 && (
                      <ol>
                        {card.beats.map((beat, beatIndex) => (
                          <li key={beatIndex}>
                            <strong>{beat.title || 'Untitled beat'}</strong>
                            {beat.when && <span className={styles.notes}>When: {beat.when}</span>}
                            {beat.tags && <span className={styles.notes}>Tags: {beat.tags.join(', ')}</span>}
                            {beat.notes && <span className={styles.notes}>{beat.notes}</span>}
                          </li>
                        ))}
                      </ol>
                    )}
                    {card.leftOut.length > 0 && (
                      <div className={styles.leftOut}>
                        <strong>Left out</strong>
                        {card.leftOut.map((line, lineIndex) => <span key={lineIndex}>{line}</span>)}
                      </div>
                    )}
                  </details>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className={styles.actions}>
          <button type='button' onClick={onClose}>Cancel</button>
          <button type='button' className={styles.primary} disabled={chosen.length === 0} onClick={() => onImport(chosen)}>
            {chosen.length === 0 ? 'Add cards' : `Add ${plural(chosen.length, 'card')}`}
          </button>
        </div>
      </div>
    </div>
  );
};
