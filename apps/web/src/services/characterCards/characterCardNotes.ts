import type {LoreDocument, LoreDocumentLink} from '../../entityTypes';
import type {RAGProvider} from '../rag/RAGService';
import {deleteLoreDocument, replaceLoreEntityProposals, replaceLoreFactProposals} from '../storage';

/** True for a Source Note made by a character card import: only cards come from PNG or JSON files. */
export const isCharacterCardNote = (note: Pick<LoreDocument, 'source'>): boolean =>
  note.source.type === 'import' && /\.(png|json)$/i.test(note.source.fileName);

/**
 * The card and lorebook notes an import made for this record alone (4.113).
 * A note also linked to another record is left out, so deleting this record
 * never offers to remove something the other one uses.
 */
export function findCharacterCardNotes(
  entityId: string,
  notes: LoreDocument[],
  links: LoreDocumentLink[]
): LoreDocument[] {
  return notes.filter((note) => {
    if (!isCharacterCardNote(note)) return false;
    const targets = links.filter((link) => link.loreDocumentId === note.id).map((link) => link.targetId);
    return targets.length > 0 && targets.every((target) => target === entityId);
  });
}

/** Removes notes with their links, pending proposals, and search entries, as Source Notes does. */
export async function deleteCharacterCardNotes(notes: LoreDocument[], ragService: RAGProvider | null): Promise<void> {
  for (const {id: loreDocumentId, projectId} of notes) {
    await deleteLoreDocument(loreDocumentId);
    await replaceLoreEntityProposals({projectId, loreDocumentId, proposals: []});
    await replaceLoreFactProposals({projectId, loreDocumentId, proposals: []});
    await ragService?.deleteDocument(`lore:${loreDocumentId}`);
  }
}
