import type {EntityImage} from '../../entityTypes';
import {loadImage} from '../../utils/imageFiles';
import {buildPortraitThumbnail} from '../worldBible/entityImages';
import type {CharacterCardPicture} from './characterCardImport';
import {bytesToDataUrl, dataUrlBytes, pngSize, stripCardChunks} from './characterCardPng';

/**
 * A PNG card's picture for the import (slice 4.100b): the image without its
 * card chunks, with a portrait thumbnail. Null when the picture cannot be
 * read; the card itself still imports.
 */
export async function readCardPicture(bytes: Uint8Array): Promise<CharacterCardPicture | null> {
  try {
    const image = stripCardChunks(bytes);
    const {width, height} = pngSize(image);
    if (!(width > 0) || !(height > 0)) return null;
    const dataUrl = bytesToDataUrl(image, 'image/png');
    return {
      dataUrl,
      mimeType: 'image/png',
      width,
      height,
      byteLength: image.byteLength,
      thumbnailDataUrl: await buildPortraitThumbnail({dataUrl, width, height})
    };
  } catch {
    return null;
  }
}

/**
 * The portrait as PNG bytes for a card (slice 4.100b). A PNG is used as
 * stored; JPEG, WebP, and GIF are redrawn as PNG, since card readers look for
 * the card in a PNG. Null when the image cannot be redrawn here.
 */
export async function portraitPngBytes(image: Pick<EntityImage, 'dataUrl' | 'mimeType' | 'width' | 'height'>): Promise<Uint8Array | null> {
  if (image.mimeType === 'image/png') return dataUrlBytes(image.dataUrl);
  const element = await loadImage(image.dataUrl);
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas');
  const context = canvas?.getContext('2d') ?? null;
  if (!element || !canvas || !context) return null;
  canvas.width = image.width;
  canvas.height = image.height;
  context.drawImage(element, 0, 0);
  const dataUrl = canvas.toDataURL('image/png');
  return dataUrl.startsWith('data:image/png') ? dataUrlBytes(dataUrl) : null;
}
