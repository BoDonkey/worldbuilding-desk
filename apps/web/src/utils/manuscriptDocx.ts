import type {WritingDocument} from '../entityTypes';
import {
  authorSurname,
  MANUSCRIPT_FONT_NAMES,
  roundedWordCount,
  type ManuscriptSettings
} from './manuscriptFormat';
import {
  buildDocxPackage,
  DOCX_DOCUMENT_OPEN,
  escapeXml,
  exportBlocks,
  textToWordRunXml
} from './sceneExport';
import {sanitizeFileNamePart, triggerBytesDownload} from './downloadJson';

/**
 * DOCX in standard manuscript format (slice 4.101): 12pt Times New Roman or
 * Courier, double spaced, 1" margins, every paragraph indented half an inch
 * with no gap, scene breaks as a centered `#`, each chapter on a new page, a
 * header of surname / SHORT TITLE / page, and a title page with the contact
 * block and a rounded word count. Layout lives in named Word styles so a
 * typesetter can restyle the file. Scene titles are left out; the text itself
 * is unchanged.
 */

/** A chapter card's explicit scene links, in chapter order. */
export interface ManuscriptChapter {
  id: string;
  title: string;
  sceneIds: readonly string[];
}

export interface ManuscriptParams {
  title: string;
  scenes: WritingDocument[];
  chapters: ManuscriptChapter[];
  settings: ManuscriptSettings;
}

const SCENE_BREAK_MARK = '#';
/** Half an inch, in twentieths of a point. */
const INDENT = 720;
/** The text width on a Letter page with 1" margins. */
const TEXT_WIDTH = 9360;

const paragraph = (style: string, runs: string, extra = '') =>
  `<w:p><w:pPr><w:pStyle w:val="${style}"/>${extra}</w:pPr>${runs}</w:p>`;

const run = (value: string) => `<w:r><w:t xml:space="preserve">${escapeXml(value)}</w:t></w:r>`;

/** Words in the manuscript body, as the title page counts them. */
export function manuscriptWordCount(scenes: readonly WritingDocument[]): number {
  return scenes.reduce(
    (total, scene) =>
      total +
      exportBlocks(scene)
        .filter((block) => block.kind !== 'scene-break')
        .reduce((sum, block) => sum + block.text.split(/\s+/).filter(Boolean).length, 0),
    0
  );
}

export function buildManuscriptStylesXml(settings: ManuscriptSettings): string {
  const font = MANUSCRIPT_FONT_NAMES[settings.font];
  const noIndent = '<w:ind w:firstLine="0"/>';
  const style = (id: string, name: string, pPr: string, rPr = '', next = 'Normal') =>
    `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/>` +
    `<w:basedOn w:val="Normal"/><w:next w:val="${next}"/><w:qFormat/><w:pPr>${pPr}</w:pPr>` +
    (rPr ? `<w:rPr>${rPr}</w:rPr>` : '') +
    '</w:style>';
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    '<w:docDefaults>' +
    `<w:rPrDefault><w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:eastAsia="${font}" w:cs="${font}"/>` +
    '<w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault>' +
    '<w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="480" w:lineRule="auto"/></w:pPr></w:pPrDefault>' +
    '</w:docDefaults>' +
    '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/>' +
    `<w:pPr><w:widowControl/><w:spacing w:after="0" w:line="480" w:lineRule="auto"/><w:ind w:firstLine="${INDENT}"/></w:pPr></w:style>` +
    // Manuscript format indents the first paragraph too; the style is kept so a typesetter can change it.
    style('FirstParagraph', 'First Paragraph', `<w:ind w:firstLine="${INDENT}"/>`) +
    style('SceneBreak', 'Scene Break', `<w:keepNext/>${noIndent}<w:jc w:val="center"/>`, '', 'FirstParagraph') +
    style(
      'Heading1',
      'heading 1',
      `<w:keepNext/><w:pageBreakBefore/><w:spacing w:before="2880" w:after="480"/>${noIndent}<w:jc w:val="center"/><w:outlineLvl w:val="0"/>`,
      '',
      'FirstParagraph'
    ) +
    style('Title', 'Title', `<w:spacing w:before="3600"/>${noIndent}<w:jc w:val="center"/>`, '', 'Byline') +
    style('Byline', 'Byline', `${noIndent}<w:jc w:val="center"/>`) +
    style(
      'ContactBlock',
      'Contact Block',
      `<w:tabs><w:tab w:val="right" w:pos="${TEXT_WIDTH}"/></w:tabs><w:spacing w:line="240" w:lineRule="auto"/>${noIndent}`,
      '',
      'ContactBlock'
    ) +
    style('Header', 'header', `<w:spacing w:line="240" w:lineRule="auto"/>${noIndent}<w:jc w:val="right"/>`) +
    '</w:styles>'
  );
}

/** `Voss / GLASS HARBOR / 7`: the header on every page after the title page. */
export function buildManuscriptHeaderXml(settings: ManuscriptSettings, title: string): string {
  const shortTitle = (settings.shortTitle.trim() || title.trim()).toUpperCase();
  const label = [authorSurname(settings.authorName), shortTitle].filter(Boolean).join(' / ');
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    paragraph(
      'Header',
      run(label ? `${label} / ` : '') +
        '<w:fldSimple w:instr=" PAGE "><w:r><w:t>1</w:t></w:r></w:fldSimple>'
    ) +
    '</w:hdr>'
  );
}

function titlePageXml(params: ManuscriptParams, words: number): string {
  const {settings} = params;
  const author = settings.authorName.trim();
  const rounded = roundedWordCount(words);
  const count = rounded > 0 ? `about ${rounded.toLocaleString('en-US')} words` : '';
  const contactLines = settings.contact.split('\n').map((line) => line.trim()).filter(Boolean);
  const firstLine = [author, count].filter(Boolean);
  const contact = [
    paragraph('ContactBlock', firstLine.length === 2 ? `${run(author)}<w:r><w:tab/></w:r>${run(count)}` : run(firstLine[0] ?? '')),
    ...contactLines.map((line) => paragraph('ContactBlock', run(line)))
  ].join('');
  return (
    contact +
    paragraph('Title', textToWordRunXml(params.title.trim() || 'Untitled')) +
    (author ? paragraph('Byline', run(`by ${author}`)) : '')
  );
}

function chapterOf(chapters: readonly ManuscriptChapter[], sceneId: string): ManuscriptChapter | undefined {
  return chapters.find((chapter) => chapter.sceneIds.includes(sceneId));
}

/**
 * The body. A scene linked to a chapter card starts that chapter on a new page
 * under its heading the first time the chapter appears; every other scene
 * follows the one before it after a `#`. The first body paragraph after the
 * title page always starts a new page.
 */
function bodyXml(params: ManuscriptParams): string {
  const parts: string[] = [];
  let currentChapterId: string | null = null;
  let started = false;
  params.scenes.forEach((scene) => {
    const chapter = chapterOf(params.chapters, scene.id);
    const blocks = exportBlocks(scene);
    const startsChapter = Boolean(chapter && chapter.id !== currentChapterId);
    // An empty scene adds nothing, unless it is the first of its chapter.
    if (blocks.length === 0 && !startsChapter) return;
    let pageBreak = '';
    if (chapter && startsChapter) {
      const number = params.chapters.indexOf(chapter) + 1;
      parts.push(paragraph('Heading1', textToWordRunXml(chapter.title.trim() || `Chapter ${number}`)));
      currentChapterId = chapter.id;
    } else if (started) {
      parts.push(paragraph('SceneBreak', run(SCENE_BREAK_MARK)));
    } else {
      pageBreak = '<w:pageBreakBefore/>';
    }
    started = true;
    blocks.forEach((block, index) => {
      const breakHere = index === 0 ? pageBreak : '';
      if (block.kind === 'scene-break') {
        parts.push(paragraph('SceneBreak', run(SCENE_BREAK_MARK), breakHere));
      } else {
        parts.push(paragraph(block.kind === 'first' ? 'FirstParagraph' : 'Normal', textToWordRunXml(block.text), breakHere));
      }
    });
  });
  return parts.join('');
}

export function buildManuscriptDocx(params: ManuscriptParams): Uint8Array {
  const words = manuscriptWordCount(params.scenes);
  const documentXml =
    DOCX_DOCUMENT_OPEN +
    '<w:body>' +
    titlePageXml(params, words) +
    bodyXml(params) +
    '<w:sectPr><w:headerReference w:type="default" r:id="rIdHeader1"/>' +
    '<w:pgSz w:w="12240" w:h="15840"/>' +
    '<w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/>' +
    // No header on the title page: it has no first-page header of its own.
    '<w:titlePg/></w:sectPr>' +
    '</w:body></w:document>';
  return buildDocxPackage({
    title: params.title,
    documentXml,
    stylesXml: buildManuscriptStylesXml(params.settings),
    extraParts: [
      {
        fileName: 'header1.xml',
        xml: buildManuscriptHeaderXml(params.settings, params.title),
        contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml',
        relationshipId: 'rIdHeader1',
        relationshipType: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/header'
      }
    ]
  });
}

export function exportManuscriptDocx(params: ManuscriptParams): void {
  const stamp = new Date().toISOString().slice(0, 10);
  triggerBytesDownload(
    `${sanitizeFileNamePart(params.title)}-manuscript-${stamp}.docx`,
    buildManuscriptDocx(params),
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  );
}

/** Chapter cards as manuscript chapters: in card order, with their explicit scene links. */
export function manuscriptChapters(
  cards: ReadonlyArray<{id: string; title: string; order: number; sceneIds?: string[]}>
): ManuscriptChapter[] {
  return [...cards]
    .sort((a, b) => a.order - b.order)
    .map((card) => ({id: card.id, title: card.title, sceneIds: card.sceneIds ?? []}));
}
