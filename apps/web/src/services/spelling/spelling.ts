/*
 * Spell check in the renderer (slice 4.104). The desktop main process owns
 * the checker and the author's word list; Chromium draws the underlines. The
 * web build has no checker: there the manuscript editor keeps spellcheck off.
 */

export function spellCheckBridge(): ElectronSpellCheckAPI | null {
  return window.electronAPI?.spellCheck ?? null;
}

const state = {enabled: false, namesReady: false};

/**
 * Turns underlines on or off for the whole page: every field inherits the
 * page's `spellcheck`, and the manuscript editor sets none of its own. It
 * stays off until Check spelling is known and the open project's names have
 * reached the checker.
 *
 * Chromium checks text only where the author types or a word is replaced,
 * and keeps an answer until then; it never checks the page again on its own.
 * So names must arrive before checking starts, or they stay underlined.
 * Turning spellcheck off does remove every underline at once.
 */
export function setSpellCheckState(change: {enabled?: boolean; namesReady?: boolean}): void {
  Object.assign(state, change);
  document.documentElement.spellcheck = state.enabled && state.namesReady;
}

const WORD_CHARACTER = /[\p{L}\p{M}'\u2019]/u;

/** The word around `offset` in `text`, without apostrophes at its ends. */
export function wordAround(text: string, offset: number): {start: number; end: number; word: string} | null {
  let start = Math.max(0, Math.min(offset, text.length));
  let end = start;
  while (start > 0 && WORD_CHARACTER.test(text[start - 1])) start -= 1;
  while (end < text.length && WORD_CHARACTER.test(text[end])) end += 1;
  while (start < end && /['\u2019]/.test(text[start])) start += 1;
  while (end > start && /['\u2019]/.test(text[end - 1])) end -= 1;
  return end > start ? {start, end, word: text.slice(start, end)} : null;
}

/** True when `text` is one word that the checker reported as misspelled. */
export function isMisspelledWord(text: string): boolean {
  const bridge = spellCheckBridge();
  if (!bridge || !document.documentElement.spellcheck) return false;
  const found = wordAround(text, 0);
  return Boolean(found && found.start === 0 && found.end === text.length && bridge.isMisspelled(text));
}
