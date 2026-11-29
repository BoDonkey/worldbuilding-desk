import type {WorldEntity} from '../../entityTypes';
import {
  ENTITY_IMAGE_STORE_NAME,
  ENTITY_STORE_NAME,
  emitEntityImagesChanged,
  LORE_DOCUMENT_LINK_STORE_NAME,
  LORE_DOCUMENT_STORE_NAME,
  putEntityInTransaction,
  putLoreDocumentInTransaction,
  putLoreDocumentLinksInTransaction,
  runProjectWriteTransaction
} from '../storage';
import type {RAGProvider} from '../rag/RAGService';
import {indexWorldBibleRecords} from '../worldBible/worldBibleRecordSave';
import type {CharacterCardImportRecords} from './characterCardImport';

/**
 * Saves an imported card in one write: the draft character (if new), the card
 * note, the lorebook notes, their links, and a PNG card's picture commit
 * together or not at all. An existing character takes the picture as its
 * portrait only when it has none.
 * Search indexing follows the commit and never blocks the import.
 */
export async function saveCharacterCardImport(
  records: CharacterCardImportRecords,
  params: {ragService: RAGProvider | null; categorySlug?: string}
): Promise<void> {
  const notes = [records.cardNote, ...records.lorebookNotes];
  await runProjectWriteTransaction(
    [ENTITY_STORE_NAME, LORE_DOCUMENT_STORE_NAME, LORE_DOCUMENT_LINK_STORE_NAME, ENTITY_IMAGE_STORE_NAME],
    async (tx) => {
      if (records.entity) await putEntityInTransaction(tx, records.entity);
      if (records.image) {
        await tx.put(ENTITY_IMAGE_STORE_NAME, records.image);
        tx.afterCommit(emitEntityImagesChanged);
        if (!records.entity && records.portrait) {
          const existing = await tx.get<WorldEntity>(ENTITY_STORE_NAME, records.image.entityId);
          if (existing && !existing.portrait) {
            await putEntityInTransaction(tx, {...existing, portrait: records.portrait, updatedAt: records.image.createdAt});
          }
        }
      }
      for (const note of notes) await putLoreDocumentInTransaction(tx, note);
      await putLoreDocumentLinksInTransaction(tx, records.links);
    }
  );

  const {ragService} = params;
  if (!ragService) return;
  const targetId = records.links[0]?.targetId;
  try {
    if (records.entity) {
      await indexWorldBibleRecords(
        [{entity: records.entity, categorySlug: params.categorySlug ?? ''}],
        {ragService, shodhService: null}
      );
    }
    for (const note of notes) {
      await ragService.indexDocument(`lore:${note.id}`, note.title, note.content, 'lore', {
        tags: [note.kind, 'lore'],
        entityIds: targetId ? [targetId] : []
      });
    }
  } catch {
    // Search catches up on its next rebuild; the import itself is saved.
  }
}
