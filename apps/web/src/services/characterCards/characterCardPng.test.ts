import {describe, expect, it} from 'vitest';
import {crc32} from '../../utils/zip';
import {readCharacterCardFile, readPngCardChunks} from './characterCardParse';
import {bytesToDataUrl, dataUrlBytes, encodeCardChunkText, pngSize, stripCardChunks, writeCardPng} from './characterCardPng';

// A 40 × 20 red PNG with no text chunks.
const PLAIN = Uint8Array.from(
  atob('iVBORw0KGgoAAAANSUhEUgAAACgAAAAUCAIAAABwJOjsAAAAJElEQVR4nGM4oaExIIhh1OJRi0ctHrV41OJRi0ctHrV45FgMAK3qay69l+VGAAAAAElFTkSuQmCC'),
  (char) => char.charCodeAt(0)
);

const card = (name: string) => ({spec: 'chara_card_v2', spec_version: '2.0', data: {name, description: 'Smith of Glass Harbør.'}});

function chunkTypes(bytes: Uint8Array): string[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const types: string[] = [];
  for (let offset = 8; offset < bytes.length; ) {
    const length = view.getUint32(offset);
    const typeBytes = bytes.subarray(offset + 4, offset + 8);
    types.push(String.fromCharCode(...typeBytes));
    // Every chunk's CRC covers its type and data.
    expect(view.getUint32(offset + 8 + length)).toBe(crc32(bytes.subarray(offset + 4, offset + 8 + length)));
    offset += 12 + length;
  }
  return types;
}

describe('character card PNGs', () => {
  it('reads the pixel size from the header', () => {
    expect(pngSize(PLAIN)).toEqual({width: 40, height: 20});
  });

  it('writes a card the parser reads back, before the image data, with valid CRCs', async () => {
    const written = writeCardPng(PLAIN, card('Mira Voss'));
    expect(chunkTypes(written)).toEqual(['IHDR', 'tEXt', 'IDAT', 'IEND']);
    const parsed = await readCharacterCardFile(written);
    expect(parsed.name).toBe('Mira Voss');
    expect(parsed.description).toBe('Smith of Glass Harbør.');
    expect(pngSize(written)).toEqual({width: 40, height: 20});
  });

  it('replaces a card already in the image instead of adding a second', async () => {
    const twice = writeCardPng(writeCardPng(PLAIN, card('Old Name')), card('New Name'));
    expect(chunkTypes(twice).filter((type) => type === 'tEXt')).toHaveLength(1);
    expect((await readCharacterCardFile(twice)).name).toBe('New Name');
  });

  it('strips the card chunks and keeps the image', async () => {
    const stripped = stripCardChunks(writeCardPng(PLAIN, card('Mira')));
    expect(stripped).toEqual(PLAIN);
    expect((await readPngCardChunks(stripped)).size).toBe(0);
  });

  it('round-trips bytes through a data URL and encodes large cards', () => {
    expect(dataUrlBytes(bytesToDataUrl(PLAIN, 'image/png'))).toEqual(PLAIN);
    const big = {data: {name: 'x'.repeat(100_000)}};
    expect(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encodeCardChunkText(big)), (c) => c.charCodeAt(0))))).toEqual(big);
  });

  it('refuses a file that is not a PNG', () => {
    expect(() => stripCardChunks(new TextEncoder().encode('{"name":"x"}'))).toThrow('not a PNG');
  });
});
