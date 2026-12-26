import type {ChapterCard} from '../../entityTypes';
import type {StoryDashboard} from '../dashboard/storyDashboard';

/*
 * Word counts and optional targets on chapter cards (Slice 4.118). Counts are
 * the Story Dashboard's: whole scenes linked to a card. The wording only
 * states the numbers; a target is the author's note, not a goal to be judged by.
 */

export const TARGET_MAX_WORDS = 1_000_000;

const format = (value: number) => value.toLocaleString('en-US');
const words = (value: number) => `${format(value)} word${value === 1 ? '' : 's'}`;

/** A target as typed, "3,000" or "3000"; undefined when there is no number above zero. */
export function parseTarget(text: string): number | undefined {
  const value = Number(text.replace(/\D/g, ''));
  return value > 0 ? Math.min(value, TARGET_MAX_WORDS) : undefined;
}

type Chapter = Pick<StoryDashboard['chapters'][number], 'cardId' | 'wordCount' | 'sourceSceneIds'>;

/** The line on the chapter list; null when the card has neither linked scenes nor a target. */
export function cardWordsLine(card: ChapterCard, chapters: Chapter[]): string | null {
  const chapter = chapters.find((entry) => entry.cardId === card.id);
  const target = card.targetWords;
  if (!chapter) return target ? `No linked scene · target ${format(target)}` : null;
  return target ? `${format(chapter.wordCount)} of ${words(target)}` : words(chapter.wordCount);
}

/** The fuller line on the open card. */
export function cardWordsDetail(card: ChapterCard, chapters: Chapter[]): string {
  const chapter = chapters.find((entry) => entry.cardId === card.id);
  if (!chapter) return 'No linked scene to count yet.';
  const scenes = chapter.sourceSceneIds.length;
  return `${cardWordsLine(card, chapters)}, in ${scenes} linked scene${scenes === 1 ? '' : 's'}`;
}

/** The board's totals. A scene linked to two cards is counted once. */
export function boardWordsLines(cards: ChapterCard[], dashboard: Pick<StoryDashboard, 'chapters' | 'scenes'>): string[] {
  const linked = new Set(dashboard.chapters.flatMap((chapter) => chapter.sourceSceneIds));
  const total = dashboard.scenes.filter((scene) => linked.has(scene.sceneId)).reduce((sum, scene) => sum + scene.wordCount, 0);
  const targets = cards.flatMap((card) => card.targetWords ?? []);
  return [
    ...(linked.size > 0 ? [`${words(total)} in linked scenes`] : []),
    ...(targets.length > 0
      ? [`Targets add up to ${format(targets.reduce((sum, value) => sum + value, 0))}, on ${targets.length} of ${cards.length} card${cards.length === 1 ? '' : 's'}`]
      : [])
  ];
}
