import {useState} from 'react';
import type {PlotPoint} from '../entityTypes';
import {addEntry, linksOf, type BoardLinks, type BoardRecord} from '../services/corkboard/boardLinks';

export interface BeatFormValues {
  title: string;
  when: string;
  notes: string;
  links: BoardLinks;
  /** Typed in the links box but not added yet. */
  linkDraft: string;
}

/** What a saved form stores on a beat. */
export interface BeatFields extends BoardLinks {
  title: string;
  when: string;
  notes: string;
}

/**
 * Links as the form shows them: the author's changes since `base`, on top of
 * what the beat has now. "Link all" on the card can add to a beat while its
 * form is open, and saving the form must not take those links away.
 */
export function mergeOpenLinks(base: BoardLinks, edited: BoardLinks, latest: BoardLinks): BoardLinks {
  const merge = (from: string[], mine: string[], now: string[]) => [
    ...mine.filter((entry) => now.includes(entry) || !from.includes(entry)),
    ...now.filter((entry) => !from.includes(entry) && !mine.includes(entry))
  ];
  return {
    entityIds: merge(base.entityIds, edited.entityIds, latest.entityIds),
    tags: merge(base.tags, edited.tags, latest.tags)
  };
}

const sameLinks = (a: BoardLinks, b: BoardLinks) =>
  a.entityIds.join('\n') === b.entityIds.join('\n') && a.tags.join('\n') === b.tags.join('\n');

const NO_LINKS: BoardLinks = {entityIds: [], tags: []};

/** One beat form: a new beat, or the one passed in. */
export function useBeatForm(point?: PlotPoint) {
  const [text, setText] = useState({title: point?.title ?? '', when: point?.when ?? '', notes: point?.notes ?? '', linkDraft: ''});
  const latest = point ? linksOf(point) : NO_LINKS;
  const [edits, setEdits] = useState({base: latest, links: latest});
  const values: BeatFormValues = {...text, links: mergeOpenLinks(edits.base, edits.links, latest)};
  const isUnsaved =
    text.title !== (point?.title ?? '') || text.when !== (point?.when ?? '') || text.notes !== (point?.notes ?? '') ||
    text.linkDraft.trim() !== '' || !sameLinks(values.links, latest);
  return {
    values,
    /** Something here would be lost if the form closed. */
    isUnsaved,
    change: (patch: Partial<typeof text>) => setText((current) => ({...current, ...patch})),
    changeLinks: (links: BoardLinks) => setEdits({base: latest, links})
  };
}

/** What to store, including a link typed but not added; null when the form is not ready to save. */
export function beatFromForm(values: BeatFormValues, records: BoardRecord[] | null, knownTags: string[]): BeatFields | null {
  const title = values.title.trim();
  const links = values.linkDraft.trim() ? addEntry(values.links, values.linkDraft, records ?? [], knownTags) : values.links;
  if (!title || !links || (values.linkDraft.trim() && !records)) return null;
  return {title, when: values.when.trim(), notes: values.notes.trim(), ...links};
}
