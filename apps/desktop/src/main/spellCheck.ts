import {mkdir, readFile, rename, writeFile} from 'node:fs/promises';
import path from 'node:path';

/**
 * The app's own spell checker (slice 4.104). Chromium draws the underlines,
 * but every word it checks comes here: Electron's built-in checker is off, so
 * nothing is downloaded and the system dictionary is never read or written.
 *
 * A word is spelled correctly when it is, in this order:
 * 1. a canon name: a word of a World Bible record's name or alias in the open
 *    project, held only in memory;
 * 2. one of the author's words, added with Add to dictionary and kept in
 *    `spell-check.json` in the data folder, for all projects;
 * 3. in the bundled English dictionary.
 */

/** What the checker needs from a Hunspell-style dictionary (nspell). */
export interface Speller {
  correct(word: string): boolean;
  suggest(word: string): string[];
}

export interface SpellCheckPreferences {
  enabled: boolean;
  words: string[];
}

export const MAX_SUGGESTIONS = 5;
const MAX_WORD_LENGTH = 64;
const MAX_PROJECT_WORDS = 20_000;
const DEFAULT_PREFERENCES: SpellCheckPreferences = {enabled: true, words: []};

/** Chromium can send the halves of a contraction ("doesn" + "t", "I" + "ve"). */
const CONTRACTION_ENDINGS = ["'t", "'ve", "'ll", "'re", "'d", "'s", "'m"];
const CONTRACTION_TAILS = new Set(['t', 've', 'll', 're', 'd', 's', 'm']);

/** Curly apostrophes become straight ones, so both spellings check the same. */
export function normalizeWord(word: string): string {
  return word.replace(/[\u2018\u2019\u02bc]/g, "'").trim();
}

/** "Sera's" → "Sera", "Brannics'" → "Brannics"; anything else unchanged. */
function withoutPossessive(word: string): string {
  if (/'s$/i.test(word)) return word.slice(0, -2);
  if (/s'$/i.test(word)) return word.slice(0, -1);
  return word;
}

/** A word the author may add: letters, with apostrophes or hyphens inside. */
export function validAuthorWord(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const word = normalizeWord(value);
  if (!word || word.length > MAX_WORD_LENGTH) return null;
  return /^\p{L}[\p{L}\p{M}'-]*$/u.test(word) ? word : null;
}

/** Splits record names and aliases into the single words Chromium checks. */
export function projectWordsFrom(names: unknown): string[] {
  if (!Array.isArray(names)) return [];
  const words = new Set<string>();
  for (const name of names) {
    if (typeof name !== 'string') continue;
    for (const part of normalizeWord(name).split(/[^\p{L}\p{M}']+/u)) {
      const word = withoutPossessive(part.replace(/^'+|'+$/g, ''));
      if (word) words.add(word.toLowerCase());
      if (words.size >= MAX_PROJECT_WORDS) return [...words];
    }
  }
  return [...words];
}

export class SpellChecker {
  private projectWords = new Set<string>();
  private authorWords = new Set<string>();
  private speller: Speller | null = null;

  constructor(private readonly loadSpeller: () => Speller) {}

  /** The dictionary is read the first time a word is checked, never at startup. */
  private dictionary(): Speller {
    this.speller ??= this.loadSpeller();
    return this.speller;
  }

  setProjectWords(words: readonly string[]): void {
    this.projectWords = new Set(words.map((word) => word.toLowerCase()));
  }

  setAuthorWords(words: readonly string[]): void {
    this.authorWords = new Set(words.map((word) => normalizeWord(word).toLowerCase()));
  }

  isCorrect(rawWord: string): boolean {
    const word = normalizeWord(rawWord).replace(/^'+|'+$/g, '');
    if (!word || /\d/.test(word)) return true;
    const lower = word.toLowerCase();
    const base = withoutPossessive(word);
    const baseLower = base.toLowerCase();
    if (this.projectWords.has(lower) || this.projectWords.has(baseLower)) return true;
    if (this.authorWords.has(lower) || this.authorWords.has(baseLower)) return true;
    if (CONTRACTION_TAILS.has(lower)) return true;
    const speller = this.dictionary();
    if (speller.correct(word) || (base !== word && speller.correct(base))) return true;
    return CONTRACTION_ENDINGS.some((ending) => speller.correct(word + ending));
  }

  /** The words of a batch that are misspelled. */
  check(words: readonly string[]): string[] {
    return words.filter((word) => !this.isCorrect(word));
  }

  /**
   * Up to five corrections. Two swapped neighbouring letters ("teh") is the
   * commonest typo and nspell can miss it, so those fixes come first.
   */
  suggest(rawWord: string): string[] {
    const word = normalizeWord(rawWord);
    if (!word || this.isCorrect(word)) return [];
    const speller = this.dictionary();
    const swapped: string[] = [];
    for (let i = 0; i < word.length - 1; i += 1) {
      const candidate = word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2);
      if (candidate !== word && speller.correct(candidate)) swapped.push(candidate);
    }
    return [...new Set([...swapped, ...speller.suggest(word)])].slice(0, MAX_SUGGESTIONS);
  }
}

function normalizePreferences(value: unknown): SpellCheckPreferences {
  const record = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
  return {
    enabled: typeof record.enabled === 'boolean' ? record.enabled : DEFAULT_PREFERENCES.enabled,
    words: sortWords(Array.isArray(record.words) ? record.words.map(validAuthorWord) : [])
  };
}

/** Distinct words, case ignored, in alphabetical order. */
function sortWords(words: readonly (string | null)[]): string[] {
  const byKey = new Map<string, string>();
  for (const word of words) if (word && !byKey.has(word.toLowerCase())) byKey.set(word.toLowerCase(), word);
  return [...byKey.values()].sort((a, b) => a.localeCompare(b, 'en', {sensitivity: 'base'}));
}

/** Check spelling on or off, and the author's words: `spell-check.json` in the data folder. */
export class SpellCheckPreferenceStore {
  private readonly filePath: string;
  private current: SpellCheckPreferences = {...DEFAULT_PREFERENCES};
  private loading: Promise<SpellCheckPreferences> | null = null;

  constructor(params: {directory: string; fileName?: string}) {
    this.filePath = path.join(params.directory, params.fileName ?? 'spell-check.json');
  }

  load(): Promise<SpellCheckPreferences> {
    this.loading = (async () => {
      try {
        this.current = normalizePreferences(JSON.parse(await readFile(this.filePath, 'utf8')));
      } catch {
        this.current = {...DEFAULT_PREFERENCES};
      }
      return this.get();
    })();
    return this.loading;
  }

  async whenLoaded(): Promise<SpellCheckPreferences> {
    await (this.loading ?? this.load());
    return this.get();
  }

  get(): SpellCheckPreferences {
    return {...this.current, words: [...this.current.words]};
  }

  setEnabled(enabled: boolean): Promise<SpellCheckPreferences> {
    return this.save((current) => ({...current, enabled}));
  }

  addWord(word: string): Promise<SpellCheckPreferences> {
    return this.save((current) => ({...current, words: sortWords([...current.words, word])}));
  }

  removeWord(word: string): Promise<SpellCheckPreferences> {
    const key = normalizeWord(word).toLowerCase();
    return this.save((current) => ({...current, words: current.words.filter((w) => w.toLowerCase() !== key)}));
  }

  private async save(change: (current: SpellCheckPreferences) => SpellCheckPreferences) {
    await this.whenLoaded();
    const next = normalizePreferences(change(this.get()));
    await mkdir(path.dirname(this.filePath), {recursive: true});
    const temporary = `${this.filePath}.tmp`;
    await writeFile(temporary, JSON.stringify(next), 'utf8');
    await rename(temporary, this.filePath);
    this.current = next;
    return this.get();
  }
}
