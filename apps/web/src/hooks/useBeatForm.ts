import {useCallback, useState} from 'react';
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

const EMPTY: BeatFormValues = {title: '', when: '', notes: '', links: {entityIds: [], tags: []}, linkDraft: ''};

/** The Corkboard's add/edit beat form. */
export function useBeatForm() {
  const [values, setValues] = useState<BeatFormValues>(EMPTY);
  const [editingBeatId, setEditingBeatId] = useState<string | null>(null);

  const change = useCallback((patch: Partial<BeatFormValues>) => setValues((current) => ({...current, ...patch})), []);
  const reset = useCallback(() => {
    setValues(EMPTY);
    setEditingBeatId(null);
  }, []);
  const edit = useCallback((point: PlotPoint) => {
    setEditingBeatId(point.id);
    setValues({title: point.title, when: point.when ?? '', notes: point.notes ?? '', links: linksOf(point), linkDraft: ''});
  }, []);

  return {values, editingBeatId, change, reset, edit};
}

/** What to store, including a link typed but not added; null when the form is not ready to save. */
export function beatFromForm(values: BeatFormValues, records: BoardRecord[] | null, knownTags: string[]) {
  const title = values.title.trim();
  const links = values.linkDraft.trim() ? addEntry(values.links, values.linkDraft, records ?? [], knownTags) : values.links;
  if (!title || !links || (values.linkDraft.trim() && !records)) return null;
  return {title, when: values.when.trim(), notes: values.notes.trim(), ...links};
}
