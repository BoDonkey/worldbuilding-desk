import {BrowserWindow, ipcMain, Menu, type MenuItemConstructorOptions} from 'electron';
import {
  DEFAULT_INTERFACE_SIZE,
  isInterfaceSize,
  stepInterfaceSize,
  type InterfaceSize,
  type InterfaceSizeStore
} from './interfaceSize';

/**
 * Electron's default application menu, with its own zoom commands (which use
 * other steps and are not saved) replaced by ones that set the interface size.
 */
export function applicationMenuTemplate(
  platform: NodeJS.Platform,
  zoom: {in: () => void; out: () => void; reset: () => void}
): MenuItemConstructorOptions[] {
  return [
    ...(platform === 'darwin' ? [{role: 'appMenu'} as const] : []),
    {role: 'fileMenu'},
    {role: 'editMenu'},
    {
      label: 'View',
      submenu: [
        {role: 'reload'},
        {role: 'forceReload'},
        {role: 'toggleDevTools'},
        {type: 'separator'},
        {id: 'zoom-reset', label: 'Actual Size', accelerator: 'CommandOrControl+0', click: zoom.reset},
        {id: 'zoom-in', label: 'Zoom In', accelerator: 'CommandOrControl+Plus', click: zoom.in},
        // The same key without Shift.
        {
          label: 'Zoom In',
          accelerator: 'CommandOrControl+=',
          visible: false,
          acceleratorWorksWhenHidden: true,
          click: zoom.in
        },
        {id: 'zoom-out', label: 'Zoom Out', accelerator: 'CommandOrControl+-', click: zoom.out},
        {type: 'separator'},
        {role: 'togglefullscreen'}
      ]
    },
    {role: 'windowMenu'}
  ];
}

export interface InterfaceSizeService {
  /** The zoom a new window starts with. */
  zoomFactor: () => number;
  /** Keeps a window at the size whenever it loads a page. */
  attachWindow: (win: BrowserWindow) => void;
}

/** Registers the `interface-size:*` channels and the application menu. */
export function setupInterfaceSize(store: InterfaceSizeStore): InterfaceSizeService {
  const zoomFactor = () => store.get() / 100;

  const change = (size: InterfaceSize): InterfaceSize => {
    try {
      store.set(size);
    } catch (error) {
      console.error('Could not save the interface size', error);
    }
    for (const win of BrowserWindow.getAllWindows()) {
      if (win.isDestroyed()) continue;
      win.webContents.setZoomFactor(zoomFactor());
      win.webContents.send('interface-size:changed', size);
    }
    return size;
  };

  ipcMain.handle('interface-size:get', () => store.get());
  ipcMain.handle('interface-size:set', (_event, value: unknown) =>
    isInterfaceSize(value) ? change(value) : store.get()
  );

  Menu.setApplicationMenu(
    Menu.buildFromTemplate(
      applicationMenuTemplate(process.platform, {
        in: () => change(stepInterfaceSize(store.get(), 1)),
        out: () => change(stepInterfaceSize(store.get(), -1)),
        reset: () => change(DEFAULT_INTERFACE_SIZE)
      })
    )
  );

  return {
    zoomFactor,
    // Chromium remembers its own zoom for a page's address, which would win over the window's.
    attachWindow: (win) => {
      win.webContents.on('did-navigate', () => win.webContents.setZoomFactor(zoomFactor()));
    }
  };
}
