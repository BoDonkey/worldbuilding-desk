import {normalizeNameExact, normalizeNameLoose} from './nameMatching';

/**
 * Names that look like a misspelling of each other (Slice 4.126). This only
 * ever backs a question to the author ("Did you mean Kaelen?"); it must not be
 * used to decide that two names are the same.
 *
 * Names are compared word by word. How many letters a word may differ by
 * depends on its length, because short names one letter apart are usually
 * different people ("Mara", "Sara"). Two swapped letters count as one.
 */
const allowedDifferences = (wordLength: number): number =>
  wordLength < 5 ? 0 : wordLength < 9 ? 1 : 2;

/** Across a whole name, however many words it has. */
const MAX_NAME_DIFFERENCES = 2;

const splitComparableWords = (name: string): string[][] =>
  normalizeNameLoose(
    name
      .trim()
      .replace(/['’]s$/i, '')
      .replace(/['’]/g, ''),
    {dropLeadingArticle: true}
  )
    .normalize('NFD')
    // Accents on Latin letters are often left out; marks in other scripts are letters.
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .normalize('NFC')
    .split(' ')
    .filter(Boolean)
    .map((word) => [...word]);

/** Every record is compared with every other, so each name is prepared once. */
const preparedNames = new Map<string, string[][]>();
const MAX_PREPARED_NAMES = 5000;

function comparableWords(name: string): string[][] {
  let words = preparedNames.get(name);
  if (!words) {
    if (preparedNames.size >= MAX_PREPARED_NAMES) preparedNames.clear();
    words = splitComparableWords(name);
    preparedNames.set(name, words);
  }
  return words;
}

/** Letters added, dropped, changed, or swapped with their neighbour. */
function countDifferences(left: string[], right: string[]): number {
  let beforePrevious: number[] = [];
  let previous = right.map((_, index) => index + 1);
  previous.unshift(0);
  left.forEach((letter, row) => {
    const current = [row + 1];
    right.forEach((other, column) => {
      let best = Math.min(
        previous[column + 1] + 1,
        current[column] + 1,
        previous[column] + (letter === other ? 0 : 1)
      );
      if (row > 0 && column > 0 && letter === right[column - 1] && left[row - 1] === other) {
        best = Math.min(best, beforePrevious[column - 1] + 1);
      }
      current.push(best);
    });
    beforePrevious = previous;
    previous = current;
  });
  return previous[right.length];
}

/** Null when two words are too far apart to be one word misspelled. */
function wordDifferences(left: string[], right: string[]): number | null {
  const leftText = left.join('');
  const rightText = right.join('');
  if (leftText === rightText) return 0;
  const allowed = allowedDifferences(Math.min(left.length, right.length));
  if (Math.abs(left.length - right.length) > allowed) return null;
  // A plural or a family name ("the Vossens") is not a misspelling, nor is another number.
  if (leftText === `${rightText}s` || rightText === `${leftText}s`) return null;
  if (/\p{N}/u.test(leftText + rightText)) return null;
  const differences = countDifferences(left, right);
  return differences <= allowed ? differences : null;
}

/**
 * How many letters apart two names are when one looks like a misspelling of
 * the other, or null when it does not. Zero means they differ only in accents,
 * punctuation, or a leading "the". The same name written the same way is null.
 */
export function misspellingDistance(left: string, right: string): number | null {
  const leftWords = comparableWords(left);
  const rightWords = comparableWords(right);
  if (leftWords.length === 0 || leftWords.length !== rightWords.length) return null;
  let total = 0;
  for (let index = 0; index < leftWords.length; index += 1) {
    const differences = wordDifferences(leftWords[index], rightWords[index]);
    if (differences === null) return null;
    total += differences;
  }
  if (total > MAX_NAME_DIFFERENCES) return null;
  return total === 0 && normalizeNameExact(left) === normalizeNameExact(right) ? null : total;
}

export interface SpellingSuggestion {
  /** The record the name may refer to. */
  recordId: string;
  recordName: string;
  /** What to write instead: the record's name, its alias, or one word of a character's name. */
  correction: string;
}

const MAX_SUGGESTIONS = 3;

/**
 * The records an unknown name may be a misspelling of: the closest, and any
 * equally close. One word is also compared with each word of a character's
 * name, so "Kaelan" finds "Kaelen Voss".
 */
export function suggestSpellings(
  surface: string,
  known: ReadonlyArray<{id: string; name: string; type: 'character' | 'entity'}>
): SpellingSuggestion[] {
  const isOneWord = !/\s/.test(surface.trim());
  const closestByRecord = new Map<string, {correction: string; distance: number}>();
  // The first name listed for a record is its own; aliases follow.
  const recordNames = new Map<string, string>();
  known.forEach(({id, name, type}) => {
    if (!recordNames.has(id)) recordNames.set(id, name);
    const words = isOneWord && type === 'character' ? name.trim().split(/\s+/) : [];
    [name.trim(), ...(words.length > 1 ? words : [])].forEach((written) => {
      const distance = misspellingDistance(surface, written);
      if (distance === null) return;
      const closest = closestByRecord.get(id);
      if (closest && closest.distance <= distance) return;
      closestByRecord.set(id, {correction: written.replace(/^the\s+/i, ''), distance});
    });
  });
  const smallest = Math.min(...[...closestByRecord.values()].map((entry) => entry.distance));
  return [...closestByRecord]
    .filter(([, entry]) => entry.distance === smallest)
    .slice(0, MAX_SUGGESTIONS)
    .map(([recordId, {correction}]) => ({
      recordId,
      recordName: recordNames.get(recordId) ?? correction,
      correction
    }));
}
