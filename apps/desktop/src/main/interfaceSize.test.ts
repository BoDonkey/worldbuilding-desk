import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {InterfaceSizeStore, isInterfaceSize, stepInterfaceSize} from './interfaceSize';
import {applicationMenuTemplate} from './interfaceSizeIpc';

vi.mock('electron', () => ({BrowserWindow: {}, ipcMain: {}, Menu: {}}));

describe('interface size steps', () => {
  it('moves one step at a time and stops at each end', () => {
    expect(stepInterfaceSize(100, -1)).toBe(90);
    expect(stepInterfaceSize(90, -1)).toBe(80);
    expect(stepInterfaceSize(80, -1)).toBe(80);
    expect(stepInterfaceSize(110, 1)).toBe(125);
    expect(stepInterfaceSize(125, 1)).toBe(125);
  });

  it('accepts only the listed sizes', () => {
    expect([80, 90, 100, 110, 125].every(isInterfaceSize)).toBe(true);
    expect([0, 83, 500, '90', null, undefined, Number.NaN].some(isInterfaceSize)).toBe(false);
  });
});

describe('InterfaceSizeStore', () => {
  let directory: string;
  const file = () => path.join(directory, 'interface-size.json');

  beforeEach(() => {
    directory = fs.mkdtempSync(path.join(os.tmpdir(), 'interface-size-'));
  });
  afterEach(() => fs.rmSync(directory, {recursive: true, force: true}));

  it('starts at 100% and remembers a change', () => {
    const store = new InterfaceSizeStore({directory});
    expect(store.get()).toBe(100);
    store.set(80);
    expect(store.get()).toBe(80);
    expect(new InterfaceSizeStore({directory}).get()).toBe(80);
    expect(fs.readdirSync(directory)).toEqual(['interface-size.json']);
  });

  it.each(['', 'not json', 'null', '{}', '{"percent":83}', '{"percent":"90"}'])('falls back to 100%% for %j', (saved) => {
    fs.writeFileSync(file(), saved);
    expect(new InterfaceSizeStore({directory}).get()).toBe(100);
  });

  it('keeps the new size for this run when it cannot be saved', () => {
    fs.mkdirSync(file());
    const store = new InterfaceSizeStore({directory});
    expect(() => store.set(90)).toThrow();
    expect(store.get()).toBe(90);
  });
});

describe('applicationMenuTemplate', () => {
  const zoom = {in: vi.fn(), out: vi.fn(), reset: vi.fn()};
  const viewItems = (platform: NodeJS.Platform) => {
    const view = applicationMenuTemplate(platform, zoom).find((item) => item.label === 'View');
    return view?.submenu as Electron.MenuItemConstructorOptions[];
  };

  it('keeps the standard menus, with the app menu only on macOS', () => {
    const names = (platform: NodeJS.Platform) =>
      applicationMenuTemplate(platform, zoom).map((item) => item.role ?? item.label);
    expect(names('darwin')).toEqual(['appMenu', 'fileMenu', 'editMenu', 'View', 'windowMenu']);
    expect(names('win32')).toEqual(['fileMenu', 'editMenu', 'View', 'windowMenu']);
  });

  it('uses the app’s zoom commands, never Electron’s', () => {
    const items = viewItems('darwin');
    expect(items.some((item) => /zoom/i.test(item.role ?? ''))).toBe(false);
    for (const [id, handler] of [['zoom-in', zoom.in], ['zoom-out', zoom.out], ['zoom-reset', zoom.reset]] as const) {
      (items.find((item) => item.id === id)?.click as () => void)();
      expect(handler).toHaveBeenCalledTimes(1);
    }
  });
});
