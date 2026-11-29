import {crc32} from '../../utils/zip';
import {CharacterCardError, isPng} from './characterCardParse';

/**
 * The image side of PNG character cards (slice 4.100b). A card PNG is an
 * ordinary image whose `chara` (V2) or `ccv3` (V3) text chunk holds the card.
 * On import the image is kept as the character's portrait with those chunks
 * taken out, so the stored image never carries a stale card. On export the
 * portrait gets a fresh `chara` chunk. Pure; nothing is saved.
 */

const CARD_KEYWORDS = new Set(['chara', 'ccv3']);
const TEXT_CHUNKS = new Set(['tEXt', 'iTXt', 'zTXt']);

interface PngChunk {
  type: string;
  /** The whole chunk: length, type, data, CRC. */
  bytes: Uint8Array;
  data: Uint8Array;
}

const latin1 = (bytes: Uint8Array) => Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');

function readChunks(bytes: Uint8Array): PngChunk[] {
  if (!isPng(bytes)) throw new CharacterCardError('This file is not a PNG image.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunks: PngChunk[] = [];
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset);
    const end = offset + 12 + length;
    if (end > bytes.length) throw new CharacterCardError('This PNG image is damaged or incomplete.');
    const type = latin1(bytes.subarray(offset + 4, offset + 8));
    chunks.push({type, bytes: bytes.subarray(offset, end), data: bytes.subarray(offset + 8, end - 4)});
    offset = end;
    if (type === 'IEND') return chunks;
  }
  throw new CharacterCardError('This PNG image is damaged or incomplete.');
}

function isCardChunk(chunk: PngChunk): boolean {
  if (!TEXT_CHUNKS.has(chunk.type)) return false;
  const separator = chunk.data.indexOf(0);
  return separator > 0 && CARD_KEYWORDS.has(latin1(chunk.data.subarray(0, separator)).toLowerCase());
}

function joinBytes(parts: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((total, part) => total + part.byteLength, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.byteLength;
  }
  return out;
}

/** The PNG's pixel size, from its header. */
export function pngSize(bytes: Uint8Array): {width: number; height: number} {
  const header = readChunks(bytes)[0];
  if (!header || header.type !== 'IHDR' || header.data.byteLength < 8) {
    throw new CharacterCardError('This PNG image is damaged or incomplete.');
  }
  const view = new DataView(header.data.buffer, header.data.byteOffset, header.data.byteLength);
  return {width: view.getUint32(0), height: view.getUint32(4)};
}

/** The same PNG without its character card text chunks. */
export function stripCardChunks(bytes: Uint8Array): Uint8Array {
  const chunks = readChunks(bytes);
  return joinBytes([bytes.subarray(0, 8), ...chunks.filter((chunk) => !isCardChunk(chunk)).map((chunk) => chunk.bytes)]);
}

function textChunk(keyword: string, text: string): Uint8Array {
  const body = joinBytes([
    new TextEncoder().encode('tEXt'),
    Uint8Array.from(`${keyword}\0${text}`, (char) => char.charCodeAt(0))
  ]);
  const chunk = new Uint8Array(body.byteLength + 8);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, body.byteLength - 4);
  chunk.set(body, 4);
  view.setUint32(chunk.byteLength - 4, crc32(body));
  return chunk;
}

/** Base64 of UTF-8 JSON, the way card PNGs store a card. */
export function encodeCardChunkText(card: unknown): string {
  const utf8 = new TextEncoder().encode(JSON.stringify(card));
  let binary = '';
  for (let index = 0; index < utf8.length; index += 0x8000) {
    binary += String.fromCharCode(...utf8.subarray(index, index + 0x8000));
  }
  return btoa(binary);
}

/**
 * Writes `card` into the PNG as a `chara` text chunk just before the image
 * data, replacing any card it already held.
 */
export function writeCardPng(imageBytes: Uint8Array, card: unknown): Uint8Array {
  const chunks = readChunks(imageBytes).filter((chunk) => !isCardChunk(chunk));
  const firstData = chunks.findIndex((chunk) => chunk.type === 'IDAT' || chunk.type === 'IEND');
  const cardChunk = textChunk('chara', encodeCardChunkText(card));
  const parts = chunks.map((chunk) => chunk.bytes);
  parts.splice(firstData, 0, cardChunk);
  return joinBytes([imageBytes.subarray(0, 8), ...parts]);
}

/** `data:image/png;base64,...` → bytes. */
export function dataUrlBytes(dataUrl: string): Uint8Array {
  const comma = dataUrl.indexOf(',');
  const binary = atob(dataUrl.slice(comma + 1));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

export function bytesToDataUrl(bytes: Uint8Array, mimeType: string): string {
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }
  return `data:${mimeType};base64,${btoa(binary)}`;
}
