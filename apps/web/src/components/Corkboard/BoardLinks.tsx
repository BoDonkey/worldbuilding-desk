import {useId, useMemo, useState} from 'react';
import type {ChapterCard} from '../../entityTypes';
import {
  addEntry,
  findUnlinkedMentions,
  matchEntry,
  type BoardLinks,
  type BoardRecord,
  type UnlinkedMention
} from '../../services/corkboard/boardLinks';
import styles from './BoardLinks.module.css';

interface LinkChipsProps {
  links: BoardLinks;
  /** Null while records are loading, when a missing one cannot be told from an unread one. */
  records: BoardRecord[] | null;
  onChange?: (links: BoardLinks) => void;
}

/** The records and tags on a card or beat. With `onChange`, each can be removed. */
export const LinkChips = ({links, records, onChange}: LinkChipsProps) => {
  if (links.entityIds.length + links.tags.length === 0) return null;
  const nameOf = (id: string) => records?.find((record) => record.id === id)?.label ?? (records ? 'Deleted record' : '…');
  const chip = (key: string, label: string, isTag: boolean, without: BoardLinks) => (
    <li key={key} className={isTag ? `${styles.chip} ${styles.tag}` : styles.chip}>
      <span>{isTag ? `#${label}` : label}</span>
      {onChange && (
        <button type='button' aria-label={`Remove ${label}`} onClick={() => onChange(without)}>×</button>
      )}
    </li>
  );
  return (
    <ul className={styles.chips}>
      {links.entityIds.map((id) =>
        chip(`record:${id}`, nameOf(id), false, {...links, entityIds: links.entityIds.filter((entry) => entry !== id)}))}
      {links.tags.map((tag) =>
        chip(`tag:${tag}`, tag, true, {...links, tags: links.tags.filter((entry) => entry !== tag)}))}
    </ul>
  );
};

interface LinksFieldProps extends Required<LinkChipsProps> {
  label: string;
  knownTags: string[];
  /** Typed but not added yet. The caller keeps it, so saving a form can include it. */
  draft: string;
  onDraftChange: (draft: string) => void;
}

/** One box for characters, places, other records, and tags. */
export const LinksField = ({label, links, records, knownTags, draft, onDraftChange, onChange}: LinksFieldProps) => {
  const inputId = useId();
  const listId = useId();
  const hintId = useId();
  const match = matchEntry(draft, records ?? []);
  const canAdd = records !== null && match.kind !== 'empty' && match.kind !== 'ambiguous';

  const add = () => {
    if (!canAdd) return;
    const next = addEntry(links, draft, records, knownTags);
    if (!next) return;
    onChange(next);
    onDraftChange('');
  };

  return (
    <div className={styles.field}>
      <label htmlFor={inputId}>{label}</label>
      <LinkChips links={links} records={records} onChange={onChange} />
      <div className={styles.entry}>
        <input
          id={inputId}
          type='text'
          list={listId}
          value={draft}
          autoComplete='off'
          aria-describedby={hintId}
          placeholder='A name from your World Bible, or any tag'
          onChange={(event) => onDraftChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing || !draft.trim()) return;
            event.preventDefault();
            add();
          }}
        />
        <button type='button' onClick={add} disabled={!canAdd}>
          {match.kind === 'record' ? 'Add link' : match.kind === 'tag' ? 'Add tag' : 'Add'}
        </button>
      </div>
      <datalist id={listId}>
        {(records ?? []).map((record) => <option key={record.id} value={record.label}>{record.group}</option>)}
        {knownTags.map((tag) => <option key={`#${tag}`} value={`#${tag}`}>Tag</option>)}
      </datalist>
      <p id={hintId} className={styles.hint} role='status'>
        {match.kind === 'ambiguous' ? 'More than one record has that name. Choose one from the list.' : ''}
      </p>
    </div>
  );
};

interface CardLinksFieldProps {
  card: ChapterCard;
  records: BoardRecord[] | null;
  knownTags: string[];
  onChange: (links: BoardLinks) => void;
}

/** The field on a chapter card, which saves as it changes. */
export const CardLinksField = ({card, onChange, ...field}: CardLinksFieldProps) => {
  const [draft, setDraft] = useState('');
  return (
    <LinksField
      {...field}
      label='Characters, places, and tags'
      links={{entityIds: card.entityIds ?? [], tags: card.tags ?? []}}
      draft={draft}
      onDraftChange={setDraft}
      onChange={onChange}
    />
  );
};

interface ViewpointFieldProps {
  className: string;
  value: string | undefined;
  records: BoardRecord[] | null;
  onChange: (entityId: string | undefined) => void;
}

export const ViewpointField = ({className, value, records, onChange}: ViewpointFieldProps) => {
  const characters = (records ?? []).filter((record) => record.isCharacter);
  const isListed = !value || characters.some((record) => record.id === value);
  return (
    <label className={className}>
      Viewpoint
      <select value={value ?? ''} onChange={(event) => onChange(event.target.value || undefined)}>
        <option value=''>Not set</option>
        {!isListed && (
          <option value={value}>
            {records ? records.find((record) => record.id === value)?.label ?? 'Deleted record' : 'Loading...'}
          </option>
        )}
        {characters.map((record) => <option key={record.id} value={record.id}>{record.label}</option>)}
      </select>
    </label>
  );
};

const whereFound = ({onCard, beatIds}: UnlinkedMention) => [
  ...(onCard ? ['card'] : []),
  ...(beatIds.length > 0 ? [`${beatIds.length} beat${beatIds.length === 1 ? '' : 's'}`] : [])
].join(', ');

interface MentionSuggestionsProps {
  card: ChapterCard;
  records: BoardRecord[] | null;
  onLink: (mentions: UnlinkedMention[]) => void;
}

/** Names the author already wrote on this card, offered as links. Nothing is linked until asked. */
export const MentionSuggestions = ({card, records, onLink}: MentionSuggestionsProps) => {
  const mentions = useMemo(() => findUnlinkedMentions(card, records ?? []), [card, records]);
  if (mentions.length === 0) return null;
  return (
    <div className={styles.suggestions} role='group' aria-label='Names found on this card'>
      <p>Named on this card or its beats, but not linked there:</p>
      <div className={styles.suggestionList}>
        {mentions.map((mention) => (
          <button key={mention.record.id} type='button' onClick={() => onLink([mention])}>
            Link {mention.record.label} <span className={styles.where}>({whereFound(mention)})</span>
          </button>
        ))}
        {mentions.length > 1 && (
          <button type='button' onClick={() => onLink(mentions)}>Link all {mentions.length}</button>
        )}
      </div>
    </div>
  );
};
