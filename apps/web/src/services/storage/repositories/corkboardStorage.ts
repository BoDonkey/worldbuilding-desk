import type {ChapterCard} from '../../../entityTypes';
import {CORKBOARD_CHAPTER_CARD_STORE_NAME, openDb} from '../db';
import {readProjectRecords} from '../projectIndex';

const compareChapterCards = (a: ChapterCard, b: ChapterCard) =>
  a.order - b.order || a.createdAt - b.createdAt || a.title.localeCompare(b.title);

export async function getChapterCardsByProjectId(
  projectId: string
): Promise<ChapterCard[]> {
  const records = await readProjectRecords<ChapterCard>(CORKBOARD_CHAPTER_CARD_STORE_NAME, projectId);
  return records.sort(compareChapterCards);
}

/**
 * Writes cards and deletions in one transaction, so a change that spans cards
 * (a beat moved from one to another) is stored whole or not at all.
 */
export async function saveChapterCards(
  chapterCards: ChapterCard[],
  deletedIds: string[] = []
): Promise<void> {
  const db = await openDb();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(CORKBOARD_CHAPTER_CARD_STORE_NAME, 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
    const store = tx.objectStore(CORKBOARD_CHAPTER_CARD_STORE_NAME);
    try {
      chapterCards.forEach((card) => store.put(card));
      deletedIds.forEach((id) => store.delete(id));
    } catch (error) {
      // A card that cannot be stored throws here; without this the earlier puts would commit.
      reject(error);
      tx.abort();
    }
  });
}
