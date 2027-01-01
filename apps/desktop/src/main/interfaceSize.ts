import fs from 'node:fs';
import path from 'node:path';

/**
 * Interface size (slice 4.115): the zoom of the whole window, so text,
 * spacing, and controls scale together. Settings and the View menu share
 * these steps and one saved value, `interface-size.json` in the data folder.
 * `apps/web/src/types/electron.d.ts` mirrors the type.
 */
export const INTERFACE_SIZES = [80, 90, 100, 110, 125] as const;
export type InterfaceSize = (typeof INTERFACE_SIZES)[number];
export const DEFAULT_INTERFACE_SIZE: InterfaceSize = 100;

export function isInterfaceSize(value: unknown): value is InterfaceSize {
  return INTERFACE_SIZES.some((size) => size === value);
}

/** The next size up or down; the largest and smallest stay where they are. */
export function stepInterfaceSize(size: InterfaceSize, direction: 1 | -1): InterfaceSize {
  return INTERFACE_SIZES[INTERFACE_SIZES.indexOf(size) + direction] ?? size;
}

/**
 * Reads and writes at once rather than in the background: the first window
 * needs the size before it opens, and quick presses of Zoom In must each
 * start from the last.
 */
export class InterfaceSizeStore {
  private readonly filePath: string;
  private current: InterfaceSize;

  constructor(params: {directory: string}) {
    this.filePath = path.join(params.directory, 'interface-size.json');
    this.current = this.read();
  }

  get(): InterfaceSize {
    return this.current;
  }

  /** The size applies even when it cannot be saved; the error is the caller's to log. */
  set(size: InterfaceSize): void {
    this.current = size;
    fs.mkdirSync(path.dirname(this.filePath), {recursive: true});
    const temporary = `${this.filePath}.tmp`;
    fs.writeFileSync(temporary, JSON.stringify({percent: size}), 'utf8');
    fs.renameSync(temporary, this.filePath);
  }

  private read(): InterfaceSize {
    try {
      const saved = JSON.parse(fs.readFileSync(this.filePath, 'utf8')) as {percent?: unknown} | null;
      return isInterfaceSize(saved?.percent) ? saved.percent : DEFAULT_INTERFACE_SIZE;
    } catch {
      return DEFAULT_INTERFACE_SIZE;
    }
  }
}
