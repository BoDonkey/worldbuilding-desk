import {readJsonPreference, writeJsonPreference} from './browserPreferences';

/**
 * Manuscript format for DOCX export (slice 4.101): standard manuscript format
 * for submitting to agents and publishers. The author's name, contact block,
 * and short title are remembered for this project on this computer only;
 * nothing is sent anywhere.
 */
export const MANUSCRIPT_FONTS = ['times', 'courier'] as const;
export type ManuscriptFont = (typeof MANUSCRIPT_FONTS)[number];

export const MANUSCRIPT_FONT_NAMES: Record<ManuscriptFont, string> = {
  times: 'Times New Roman',
  courier: 'Courier New'
};

export interface ManuscriptSettings {
  enabled: boolean;
  authorName: string;
  /** Address, email, phone, agent: one item per line. */
  contact: string;
  /** For the page header; the project name when empty. */
  shortTitle: string;
  font: ManuscriptFont;
}

export const DEFAULT_MANUSCRIPT_SETTINGS: ManuscriptSettings = {
  enabled: false,
  authorName: '',
  contact: '',
  shortTitle: '',
  font: 'times'
};

/** Per project: `manuscriptFormat:<projectId>` (removed with the project). */
export const MANUSCRIPT_FORMAT_KEY_PREFIX = 'manuscriptFormat';

const text = (value: unknown, max: number) => (typeof value === 'string' ? value.slice(0, max) : '');

function parseSettings(value: unknown): ManuscriptSettings | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  return {
    enabled: record.enabled === true,
    authorName: text(record.authorName, 200),
    contact: text(record.contact, 2000),
    shortTitle: text(record.shortTitle, 200),
    font: (MANUSCRIPT_FONTS as readonly unknown[]).includes(record.font) ? (record.font as ManuscriptFont) : 'times'
  };
}

export function readManuscriptSettings(projectId: string | null | undefined): ManuscriptSettings {
  if (!projectId) return DEFAULT_MANUSCRIPT_SETTINGS;
  return readJsonPreference(`${MANUSCRIPT_FORMAT_KEY_PREFIX}:${projectId}`, parseSettings) ?? DEFAULT_MANUSCRIPT_SETTINGS;
}

export function writeManuscriptSettings(projectId: string, settings: ManuscriptSettings): void {
  writeJsonPreference(`${MANUSCRIPT_FORMAT_KEY_PREFIX}:${projectId}`, settings);
}

/**
 * The word count agents expect on a title page: rounded to the nearest 100
 * under 10,000 words, otherwise to the nearest 1,000. Never zero for a
 * manuscript with words.
 */
export function roundedWordCount(words: number): number {
  if (words <= 0) return 0;
  const step = words < 10_000 ? 100 : 1_000;
  return Math.max(step, Math.round(words / step) * step);
}

/** The surname for the page header: the last word of the author's name. */
export function authorSurname(authorName: string): string {
  const words = authorName.trim().split(/\s+/).filter(Boolean);
  return words[words.length - 1] ?? '';
}
