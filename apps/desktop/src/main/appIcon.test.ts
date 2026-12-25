import {readFileSync} from 'node:fs';
import path from 'node:path';
import {describe, expect, it} from 'vitest';

describe('app icon', () => {
  // electron-builder falls back to Electron's icon without failing when this is missing.
  it('is a 1024x1024 PNG where electron-builder looks for it', () => {
    const png = readFileSync(path.join(__dirname, '../../build/icon.png'));
    expect(png.subarray(1, 4).toString('latin1')).toBe('PNG');
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1024, 1024]);
  });
});
