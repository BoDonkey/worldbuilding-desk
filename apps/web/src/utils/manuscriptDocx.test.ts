// @vitest-environment jsdom
import {beforeEach, describe, expect, it} from 'vitest';
import type {WritingDocument} from '../entityTypes';
import {readZipEntryText} from './unzip';
import {
  buildManuscriptDocx,
  buildManuscriptHeaderXml,
  buildManuscriptStylesXml,
  manuscriptChapters,
  manuscriptWordCount,
  type ManuscriptParams
} from './manuscriptDocx';
import {
  authorSurname,
  DEFAULT_MANUSCRIPT_SETTINGS,
  readManuscriptSettings,
  roundedWordCount,
  writeManuscriptSettings,
  type ManuscriptSettings
} from './manuscriptFormat';

const scene = (id: string, content: string, title = `Scene ${id}`): WritingDocument =>
  ({id, projectId: 'p1', title, content, createdAt: 0, updatedAt: 0}) as WritingDocument;

const settings: ManuscriptSettings = {
  enabled: true,
  authorName: 'Ada Mira Voss',
  contact: '12 Harbor Lane\nGlass Harbor, ME 04000\n\nada@example.com',
  shortTitle: 'Glass Harbor',
  font: 'times'
};

const params = (overrides: Partial<ManuscriptParams> = {}): ManuscriptParams => ({
  title: 'The Glass Harbor & Other Tides',
  scenes: [
    scene('a', '<p>One two.</p><p>Three.</p><hr><p>Four.</p>'),
    scene('b', '<p>Five six seven.</p>'),
    scene('c', '<p>Eight.</p>'),
    scene('d', '<p>Nine.</p>')
  ],
  chapters: [
    {id: 'ch1', title: 'Arrival', sceneIds: ['a', 'b']},
    {id: 'ch2', title: '', sceneIds: ['c']}
  ],
  settings,
  ...overrides
});

const documentXml = (bytes: Uint8Array) => readZipEntryText(bytes, 'word/document.xml') as Promise<string>;
/** Each paragraph as `Style: text`, in order. */
const paragraphs = (xml: string) =>
  Array.from(xml.matchAll(/<w:p>(.*?)<\/w:p>/g), ([, inner]) => {
    const style = /w:pStyle w:val="([^"]+)"/.exec(inner)?.[1] ?? 'Normal';
    const breaks = inner.includes('<w:pageBreakBefore/>') ? ' [new page]' : '';
    const text = Array.from(inner.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>|<w:tab\/>/g), (m) => m[1] ?? '\t').join('').replace(/&amp;/g, '&');
    return `${style}${breaks}: ${text}`;
  });

describe('manuscript format DOCX (4.101)', () => {
  beforeEach(() => localStorage.clear());

  it('rounds the word count the way agents expect', () => {
    expect([0, 1, 49, 151, 4_449, 9_949, 9_950, 10_000, 84_499, 85_500].map(roundedWordCount)).toEqual([
      0, 100, 100, 200, 4_400, 9_900, 10_000, 10_000, 84_000, 86_000
    ]);
  });

  it('counts body words only, not scene breaks or titles', () => {
    expect(manuscriptWordCount(params().scenes)).toBe(9);
    expect(authorSurname('  Ada Mira Voss ')).toBe('Voss');
    expect(authorSurname('')).toBe('');
  });

  it('writes a title page, then chapters on new pages with # between scenes and no scene titles', async () => {
    const xml = await documentXml(buildManuscriptDocx(params()));
    expect(paragraphs(xml)).toEqual([
      'ContactBlock: Ada Mira Voss\tabout 100 words',
      'ContactBlock: 12 Harbor Lane',
      'ContactBlock: Glass Harbor, ME 04000',
      'ContactBlock: ada@example.com',
      'Title: The Glass Harbor & Other Tides',
      'Byline: by Ada Mira Voss',
      'Heading1: Arrival',
      'FirstParagraph: One two.',
      'Normal: Three.',
      'SceneBreak: #',
      'FirstParagraph: Four.',
      'SceneBreak: #',
      'FirstParagraph: Five six seven.',
      'Heading1: Chapter 2',
      'FirstParagraph: Eight.',
      // A scene linked to no chapter follows the one before it.
      'SceneBreak: #',
      'FirstParagraph: Nine.'
    ]);
    expect(xml).not.toContain('Scene a');
    expect(xml).toContain('The Glass Harbor &amp; Other Tides');
  });

  it('starts the body on a new page when no chapter cards link the scenes', async () => {
    const xml = await documentXml(buildManuscriptDocx(params({chapters: [], scenes: [scene('e', ''), scene('a', '<p>One.</p>'), scene('b', '<p>Two.</p>')]})));
    expect(paragraphs(xml).slice(-3)).toEqual(['FirstParagraph [new page]: One.', 'SceneBreak: #', 'FirstParagraph: Two.']);
  });

  it('puts the layout in named styles: font, double spacing, half-inch indent, chapter page breaks', () => {
    const styles = buildManuscriptStylesXml(settings);
    expect(styles).toContain('w:ascii="Times New Roman"');
    expect(buildManuscriptStylesXml({...settings, font: 'courier'})).toContain('w:ascii="Courier New"');
    expect(styles).toContain('<w:sz w:val="24"/>');
    expect(styles).toMatch(/w:styleId="Normal">.*?<w:spacing w:after="0" w:line="480" w:lineRule="auto"\/><w:ind w:firstLine="720"\/>/);
    expect(styles).toMatch(/w:styleId="SceneBreak">.*?<w:jc w:val="center"\/>/);
    expect(styles).toMatch(/w:styleId="Heading1">.*?<w:pageBreakBefore\/>/);
    for (const id of ['Normal', 'FirstParagraph', 'SceneBreak', 'Heading1', 'Title', 'Byline', 'ContactBlock', 'Header']) {
      expect(styles).toContain(`w:styleId="${id}"`);
    }
  });

  it('sets 1" margins, a surname / SHORT TITLE / page header, and none on the title page', async () => {
    const bytes = buildManuscriptDocx(params());
    const xml = await documentXml(bytes);
    expect(xml).toContain('<w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"');
    expect(xml).toContain('<w:headerReference w:type="default" r:id="rIdHeader1"/>');
    expect(xml).toContain('<w:titlePg/>');
    const header = await readZipEntryText(bytes, 'word/header1.xml');
    expect(header).toBe(buildManuscriptHeaderXml(settings, 'The Glass Harbor & Other Tides'));
    expect(header).toContain('Voss / GLASS HARBOR / </w:t>');
    expect(header).toContain('<w:fldSimple w:instr=" PAGE ">');
    expect(buildManuscriptHeaderXml({...settings, shortTitle: '', authorName: ''}, 'Tides')).toContain('TIDES / </w:t>');
    expect(await readZipEntryText(bytes, 'word/_rels/document.xml.rels')).toContain(
      '<Relationship Id="rIdHeader1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>'
    );
    expect(await readZipEntryText(bytes, '[Content_Types].xml')).toContain(
      '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>'
    );
  });

  it('orders chapters by card order and remembers the settings per project', () => {
    expect(
      manuscriptChapters([
        {id: 'b', title: 'Two', order: 2, sceneIds: ['x']},
        {id: 'a', title: 'One', order: 1}
      ])
    ).toEqual([
      {id: 'a', title: 'One', sceneIds: []},
      {id: 'b', title: 'Two', sceneIds: ['x']}
    ]);
    expect(readManuscriptSettings('p1')).toEqual(DEFAULT_MANUSCRIPT_SETTINGS);
    writeManuscriptSettings('p1', settings);
    expect(readManuscriptSettings('p1')).toEqual(settings);
    expect(readManuscriptSettings('p2')).toEqual(DEFAULT_MANUSCRIPT_SETTINGS);
    localStorage.setItem('manuscriptFormat:p3', JSON.stringify({enabled: true, font: 'comic', authorName: 7}));
    expect(readManuscriptSettings('p3')).toEqual({...DEFAULT_MANUSCRIPT_SETTINGS, enabled: true});
  });
});
