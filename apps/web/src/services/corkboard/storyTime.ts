/*
 * "When" on a chapter card or beat (Slice 4.116): when it happens in the
 * story, in the author's own words ("Tue Dec 8, 5 p.m.", "three days later",
 * an invented calendar). It is never parsed, sorted, or checked against the
 * board. The board is the order the story is told; flashbacks and other
 * nonlinear stories make the two differ on purpose.
 */

/** Room for a date in the author's words. The input stops here; imported text is kept whole. */
export const WHEN_MAX_CHARS = 120;

/** " (when: Tue Dec 8)" for a line of a prompt, or nothing when the author left it empty. */
export function whenNote(when: string | undefined): string {
  const text = (when ?? '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  return ` (when: ${text.length <= WHEN_MAX_CHARS ? text : `${text.slice(0, WHEN_MAX_CHARS).trimEnd()}…`})`;
}

/** Shared by every prompt that sends the board. */
export const STORY_TIME_RULE =
  'The corkboard order is the order the story is told. "when" is the time inside the story, in the author\'s words. ' +
  'They may differ on purpose, as in a flashback or a nonlinear story: never treat that as a mistake, and never suggest reordering only to make the times run in sequence.';
