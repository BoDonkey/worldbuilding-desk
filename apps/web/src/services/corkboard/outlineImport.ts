import type {ChapterCardStatus} from '../../entityTypes';
import {mergeTags} from './boardLinks';

/**
 * Reads an outline written elsewhere into chapter cards and beats (slice
 * 4.111). Plain rules, no model: the author sees every card before any is
 * added, and whatever is not used is listed rather than dropped silently.
 *
 * Headings of one level are the cards. Inside a card, `Summary:`, `Status:`,
 * and `When:` (or `Date:`) fill those fields; a `When:` line inside a beat is
 * that beat's, and `Tags:` works the same way. A beat is a bullet ("Title: notes"), a title
 * line with its notes on the lines below, or a deeper heading.
 */

export interface OutlineBeat {
  title: string;
  /** When it happens, in the outline's words (4.116). */
  when?: string;
  /** From a `Tags:` line, separated by commas (4.117). */
  tags?: string[];
  notes: string;
}

export interface OutlineCard {
  title: string;
  when?: string;
  tags?: string[];
  summary: string;
  status: ChapterCardStatus;
  beats: OutlineBeat[];
  /** Lines of this card that will not be added, such as its `Missing:` note. */
  leftOut: string[];
}

export interface OutlineLevel {
  level: number;
  count: number;
}

export interface ParsedOutline {
  cards: OutlineCard[];
  /** The heading levels found, so the author can say which one is a chapter. */
  levels: OutlineLevel[];
  /** The level read as cards; null when the outline has no headings. */
  level: number | null;
}

export const OUTLINE_LIMITS = {characters: 1_000_000, cards: 300} as const;

const NUMBERED = /^(?:card|chapter|ch\.?|scene)\s*(?:\d+|[ivxlc]+)\b/i;
const DIVISION = /^(?:act|part|book|volume|section)\b/i;
/** Fields of a card this import does not fill, and notes the author keeps to themselves. */
const LEFT_OUT_LABEL = /^(?:scenes?|missing|to ?do|open questions?)\s*:/i;
const LABEL = /^(summary|status)\s*:\s*/i;
/** Alone on a line, or after a status: "Status: Draft. When: Tue Dec 8. Scene: ...". */
const WHEN = /^(status\s*:.*?\s)?(?:when|date)\s*:\s*(.+?)(\s+(?:scenes?|missing|summary)\s*:.*)?$/i;

interface Heading {
  level: number;
  title: string;
  line: number;
}

/** Markdown emphasis, links, and escapes, down to the words. */
function plain(value: string): string {
  return value
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__)(?=\S)(.+?)\1/g, '$2')
    .replace(/(^|[^\w*])\*(?=\S)([^*]+?)\*(?!\w)/g, '$1$2')
    .replace(/(^|[^\w_])_(?=\S)([^_]+?)_(?!\w)/g, '$1$2')
    .replace(/\\([\\`*_{}[\]()#+\-.!>~|])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function findHeadings(lines: string[]): Heading[] {
  const headings: Heading[] = [];
  lines.forEach((text, line) => {
    const match = /^ {0,3}(#{1,6})\s+(.+?)\s*#*\s*$/.exec(text);
    if (match) headings.push({level: match[1]!.length, title: plain(match[2]!), line});
  });
  if (headings.length > 0) return headings;
  // Plain text: "Chapter 3" or "Card 3. The Tower" alone on a line, after a blank one.
  lines.forEach((text, line) => {
    const title = plain(text);
    if (NUMBERED.test(title) && title.length <= 120 && !(lines[line - 1] ?? '').trim()) {
      headings.push({level: 1, title, line});
    }
  });
  return headings;
}

/** The level numbered like chapters, or else the highest repeated one that is not acts or parts. */
function guessLevel(headings: Heading[], levels: OutlineLevel[]): number {
  const numbered = levels
    .map(({level}) => ({level, count: headings.filter((entry) => entry.level === level && NUMBERED.test(entry.title)).length}))
    .sort((a, b) => b.count - a.count)[0]!;
  if (numbered.count > 0) return numbered.level;
  const isDivision = (level: number) =>
    headings.filter((entry) => entry.level === level).every((entry) => DIVISION.test(entry.title));
  return (levels.find(({level, count}) => count > 1 && !isDivision(level)) ?? levels.at(-1)!).level;
}

/** "Card 4. The Tower" → "The Tower": the board numbers its own cards. Chapter names are kept. */
const cardTitle = (title: string) => title.replace(/^card\s*\d+\s*(?:[.:)–—-]\s*|$)/i, '').trim() || title;

function readStatus(value: string): ChapterCardStatus {
  if (/\b(?:draft|drafted|drafting|in progress)\b/i.test(value)) return 'draft';
  if (/\b(?:written|done|finished|complete|final)\b/i.test(value) && !/\bnot\b/i.test(value)) return 'written';
  return 'planned';
}

/** "Title: notes" or "**Title:** notes"; a bold label wins over the first colon. */
function splitTitle(text: string): OutlineBeat {
  const bold = /^(\*\*|__)(.+?)\1\s*(.*)$/.exec(text);
  if (bold && (bold[2]!.endsWith(':') || bold[3]!.startsWith(':'))) {
    return {title: plain(bold[2]!.replace(/:$/, '')), notes: plain(bold[3]!.replace(/^:/, ''))};
  }
  const words = plain(text);
  const colon = /^(.{1,120}?):\s+(\S.*)$/.exec(words);
  return colon ? {title: colon[1]!, notes: colon[2]!} : {title: words, notes: ''};
}

const joinNotes = (...parts: string[]) => parts.filter(Boolean).join('\n');

const BULLET = /^(\s*)(?:[-*+•]|\d+[.)])\s+(.*)$/;

/** Takes the first `When:` out of a block, leaving the rest as it was. */
function takeWhen(block: string[]): {when?: string; rest: string[]} {
  for (const [index, line] of block.entries()) {
    const match = WHEN.exec(plain(BULLET.exec(line)?.[2] ?? line));
    if (!match) continue;
    // A closing full stop is the sentence's, except in "5 p.m."
    const when = match[2]!.replace(/[\s;,|]+$/, '').replace(/(?<!\b[ap]\.m)\.$/i, '');
    const others = [match[1], match[3]].map((part) => part?.trim()).filter(Boolean).join(' ');
    return {when, rest: [...block.slice(0, index), ...(others ? [others] : []), ...block.slice(index + 1)]};
  }
  return {rest: block};
}

/** Takes the `Tags:` lines out of a block. */
function takeTags(block: string[]): {tags: string[]; rest: string[]} {
  const tags: string[] = [];
  const rest = block.filter((line) => {
    const match = /^tags?\s*:\s*(.+)$/i.exec(plain(BULLET.exec(line)?.[2] ?? line));
    if (match) tags.push(...match[1]!.replace(/\.$/, '').split(/[,;]/));
    return !match;
  });
  return {tags: mergeTags([], tags), rest};
}

const addTags = (owner: {tags?: string[]}, tags: string[]) => {
  if (tags.length > 0) owner.tags = mergeTags(owner.tags ?? [], tags);
};

/** Runs of lines with no blank line between them. */
function blocksOf(lines: string[]): string[][] {
  const blocks: string[][] = [[]];
  for (const line of lines) {
    if (!line.trim() || /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)) blocks.push([]);
    else blocks.at(-1)!.push(line.replace(/^\s*>\s?/, ''));
  }
  return blocks.filter((block) => block.length > 0);
}

/** Reads one bulleted block; deeper bullets and wrapped lines join the notes of the beat above. */
function readBullets(block: string[], beats: OutlineBeat[]): void {
  const indent = Math.min(...block.flatMap((line) => {
    const match = BULLET.exec(line);
    return match ? [match[1]!.length] : [];
  }));
  let current: OutlineBeat | undefined;
  for (const line of block) {
    const match = BULLET.exec(line);
    if (match && match[1]!.length <= indent + 1) {
      current = splitTitle(match[2]!);
      beats.push(current);
    } else if (current && takeTags([line]).tags.length > 0) {
      addTags(current, takeTags([line]).tags);
    } else if (current && !current.when && takeWhen([line]).when) {
      current.when = takeWhen([line]).when;
    } else if (current) {
      current.notes = match ? joinNotes(current.notes, `- ${plain(match[2]!)}`) : `${current.notes} ${plain(line)}`.trim();
    } else {
      current = {title: plain(line), notes: ''};
      beats.push(current);
    }
  }
}

function readCard(title: string, lines: string[]): OutlineCard {
  const card: OutlineCard = {title: cardTitle(title), summary: '', status: 'planned', beats: [], leftOut: []};
  const hasSummaryLabel = lines.some((line) => /^summary\s*:/i.test(plain(line)));
  let section: OutlineBeat | null = null;
  let body: string[] = [];

  const readBody = () => {
    for (const written of blocksOf(body)) {
      if (written.every((line) => line.trim().startsWith('|'))) {
        card.leftOut.push(...written.map((line) => line.trim()));
        continue;
      }
      // Beats in a list keep their own `When:` lines; `readBullets` reads those.
      const isList = !section && written.some((line) => BULLET.test(line));
      const {tags, rest: untagged} = isList ? {tags: [], rest: written} : takeTags(written);
      const {when, rest: block} = isList ? {rest: written, when: undefined} : takeWhen(untagged);
      const isTitledBeat = !section && written.length > 1 && block.length > 0 && !LABEL.test(plain(block[0]!)) &&
        !LEFT_OUT_LABEL.test(plain(block[0]!)) && (hasSummaryLabel || Boolean(card.summary) || card.beats.length > 0);
      if (when && !isTitledBeat && !(section && !section.when)) {
        // On its own after a beat, it belongs to that beat; otherwise to the card.
        const owner = block.length === 0 && card.beats.length > 0 ? card.beats.at(-1)! : card;
        if (owner.when) card.leftOut.push(`When: ${when}`);
        else owner.when = when;
      }
      if (section && when && !section.when) section.when = when;
      if (!isTitledBeat) addTags(section ?? (block.length === 0 && card.beats.length > 0 ? card.beats.at(-1)! : card), tags);
      if (block.length === 0) continue;
      if (section) {
        // Under a deeper heading, everything is that beat's notes.
        section.notes = joinNotes(section.notes, ...block.map((line) => {
          const bullet = BULLET.exec(line);
          return bullet ? `- ${plain(bullet[2]!)}` : plain(line);
        }));
        continue;
      }
      const first = plain(block[0]!);
      const rest = block.slice(1);
      const label = LABEL.exec(first)?.[1]!.toLowerCase();
      if (label === 'summary') {
        card.summary = joinNotes(card.summary, plain([first.replace(LABEL, ''), ...rest].join(' ')));
      } else if (label === 'status') {
        // "Status: Draft. Scene: ..." may share a line.
        const [value, ...others] = first.replace(LABEL, '').split(/(?<=[.;,|])\s+/);
        card.status = readStatus(value ?? '');
        card.leftOut.push(...[...others, ...rest.map(plain)].filter(Boolean));
      } else if (LEFT_OUT_LABEL.test(first)) {
        card.leftOut.push(...block.map(plain));
      } else if (block.some((line) => BULLET.test(line))) {
        readBullets(block, card.beats);
      } else if (!hasSummaryLabel && !card.summary && card.beats.length === 0) {
        card.summary = plain(block.join(' '));
      } else if (rest.length > 0) {
        card.beats.push({title: plain(first).replace(/:$/, ''), notes: plain(rest.join(' ')), ...(when ? {when} : {})});
      } else {
        card.beats.push({...splitTitle(block[0]!), ...(when && isTitledBeat ? {when} : {})});
      }
      if (isTitledBeat) addTags(card.beats.at(-1)!, tags);
    }
    body = [];
  };

  for (const line of lines) {
    const heading = /^ {0,3}#{1,6}\s+(.+?)\s*#*\s*$/.exec(line);
    if (!heading) {
      body.push(line);
      continue;
    }
    readBody();
    section = {title: plain(heading[1]!), notes: ''};
    card.beats.push(section);
  }
  readBody();
  card.beats = card.beats.filter((beat) => beat.title || beat.notes);
  return card;
}

export function parseOutline(text: string, chosenLevel?: number): ParsedOutline {
  const lines = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/<!--[\s\S]*?-->/g, '').split('\n');
  const headings = findHeadings(lines);
  if (headings.length === 0) return {cards: [], levels: [], level: null};

  const levels = [...new Set(headings.map((entry) => entry.level))]
    .sort((a, b) => a - b)
    .map((level) => ({level, count: headings.filter((entry) => entry.level === level).length}));
  const level = levels.some((entry) => entry.level === chosenLevel) ? chosenLevel! : guessLevel(headings, levels);
  const cards = headings.flatMap((heading, index) => {
    if (heading.level !== level) return [];
    // A card ends at the next heading of its own level or above.
    const next = headings.slice(index + 1).find((entry) => entry.level <= level);
    return [readCard(heading.title, lines.slice(heading.line + 1, next?.line ?? lines.length))];
  });
  return {cards: cards.slice(0, OUTLINE_LIMITS.cards), levels, level};
}
