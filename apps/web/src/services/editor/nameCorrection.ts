import type {Editor} from '@tiptap/core';
import {findTextMatches} from '../consistency/textMatcher';

/** A misspelled name the author chose to correct in the open scene (Slice 4.126). */
export interface NameCorrection {
  documentId: string;
  surface: string;
  replacement: string;
  /** Changes with each request, so a correction is applied once. */
  token: number;
}

/**
 * Replaces every whole-word use of `surface` in the editor as one undoable
 * change. Possessive endings, formatting, and all-capitals are kept. Returns
 * how many were replaced.
 */
export function applyNameCorrection(
  editor: Editor,
  {surface, replacement}: Pick<NameCorrection, 'surface' | 'replacement'>
): number {
  const ranges: Array<{from: number; to: number; text: string}> = [];
  editor.state.doc.descendants((node, position) => {
    if (!node.isText || !node.text) return;
    findTextMatches(node.text, [{id: 'correction', surface, kind: 'review'}]).forEach((match) => {
      const written = match.reason === 'possessive' ? match.surface.slice(0, -2) : match.surface;
      const isAllCapitals = written.length > 1 && written === written.toUpperCase() && written !== written.toLowerCase();
      ranges.push({
        from: position + match.from,
        to: position + match.from + written.length,
        text: isAllCapitals ? replacement.toUpperCase() : replacement
      });
    });
  });
  if (ranges.length === 0) return 0;
  const {tr} = editor.state;
  // Last first, so earlier positions stay right.
  ranges.reverse().forEach(({from, to, text}) => tr.insertText(text, from, to));
  editor.view.dispatch(tr);
  return ranges.length;
}
