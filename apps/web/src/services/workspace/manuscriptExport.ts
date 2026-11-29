import type {WritingDocument} from '../../entityTypes';
import {exportManuscriptDocx, manuscriptChapters} from '../../utils/manuscriptDocx';
import type {ManuscriptSettings} from '../../utils/manuscriptFormat';
import {getChapterCardsByProjectId} from '../storage';

/**
 * Saves the chosen scenes as a manuscript-format DOCX (slice 4.101). Chapters
 * come from chapter cards' explicit scene links, never from titles or order.
 */
export async function exportScenesAsManuscript(params: {
  projectId: string;
  title: string;
  scenes: WritingDocument[];
  settings: ManuscriptSettings;
}): Promise<void> {
  const cards = await getChapterCardsByProjectId(params.projectId);
  exportManuscriptDocx({
    title: params.title,
    scenes: params.scenes,
    chapters: manuscriptChapters(cards),
    settings: params.settings
  });
}
