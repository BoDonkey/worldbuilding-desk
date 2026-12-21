import {contextBridge, ipcRenderer, webFrame} from 'electron';

// SPIKE (4.104): the app's own checker, in the main process.
webFrame.setSpellCheckProvider('en-US', {
  spellCheck(words, callback) {
    ipcRenderer.invoke('spell:check', words).then(callback, () => callback([]));
  }
});

type Listener<T> = (data: T) => void;

function subscribe<T>(channel: string, listener: Listener<T>) {
  const handler = (_event: Electron.IpcRendererEvent, payload: T) => listener(payload);
  ipcRenderer.on(channel, handler);
  return () => ipcRenderer.removeListener(channel, handler);
}

contextBridge.exposeInMainWorld('electronAPI', {
  llmComplete: (payload: unknown) => ipcRenderer.invoke('llm:complete', payload),
  llmStream: (payload: unknown) => ipcRenderer.invoke('llm:stream', payload),
  llmLocalContextSize: (payload: {baseUrl?: string}) => ipcRenderer.invoke('llm:local-context-size', payload),
  llmCancelStream: (requestId: string) => ipcRenderer.invoke('llm:stream:cancel', requestId),
  providerKeys: {
    status: () => ipcRenderer.invoke('provider-keys:status'),
    set: (provider: string, key: string) => ipcRenderer.invoke('provider-keys:set', provider, key),
    clear: (provider: string) => ipcRenderer.invoke('provider-keys:clear', provider)
  },
  updates: {
    get: () => ipcRenderer.invoke('updates:get'),
    check: () => ipcRenderer.invoke('updates:check'),
    download: () => ipcRenderer.invoke('updates:download'),
    install: () => ipcRenderer.invoke('updates:install'),
    setCheckAutomatically: (value: boolean) => ipcRenderer.invoke('updates:set-check-automatically', value),
    openReleasePage: () => ipcRenderer.invoke('updates:open-release-page'),
    onChange: (callback: Listener<unknown>) => subscribe('updates:changed', callback)
  },
  backups: {
    get: () => ipcRenderer.invoke('backups:get'),
    chooseFolder: () => ipcRenderer.invoke('backups:choose-folder'),
    setPreferences: (patch: unknown) => ipcRenderer.invoke('backups:set-preferences', patch),
    write: (request: {fileName: string; bytes: Uint8Array}) => ipcRenderer.invoke('backups:write', request),
    recordRun: (result: unknown) => ipcRenderer.invoke('backups:record-run', result),
    closeRunFinished: () => ipcRenderer.invoke('backups:close-run-finished'),
    onChange: (callback: Listener<unknown>) => subscribe('backups:changed', callback),
    onRunBeforeClose: (callback: Listener<void>) => subscribe('backups:run-before-close', callback)
  },
  onLLMChunk: (callback: Listener<{requestId: string; text: string}>) =>
    subscribe('llm:stream:chunk', callback),
  onLLMComplete: (callback: Listener<{requestId: string}>) =>
    subscribe('llm:stream:complete', callback),
  onLLMError: (callback: Listener<{requestId: string; message: string}>) =>
    subscribe('llm:stream:error', callback)
});
