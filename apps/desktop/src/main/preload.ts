import {contextBridge, ipcRenderer, webFrame} from 'electron';

type Listener<T> = (data: T) => void;

function subscribe<T>(channel: string, listener: Listener<T>) {
  const handler = (_event: Electron.IpcRendererEvent, payload: T) => listener(payload);
  ipcRenderer.on(channel, handler);
  return () => ipcRenderer.removeListener(channel, handler);
}

/*
 * Spell check (slice 4.104): Chromium asks this provider about the words it
 * sees and draws the underlines; the app's checker in the main process
 * decides. The misspellings it reported are kept so the manuscript editor
 * can tell, during a right-click, whether the word under the pointer is one.
 */
const MAX_REMEMBERED_MISSPELLINGS = 5_000;
const misspelled = new Set<string>();
webFrame.setSpellCheckProvider('en-US', {
  spellCheck(words, callback) {
    ipcRenderer.invoke('spellcheck:check', words).then(
      (wrong: string[]) => {
        for (const word of words) misspelled.delete(word);
        if (misspelled.size > MAX_REMEMBERED_MISSPELLINGS) misspelled.clear();
        for (const word of wrong) misspelled.add(word);
        callback(wrong);
      },
      () => callback([])
    );
  }
});
// Words the author added are no longer misspelled; every other answer stands.
ipcRenderer.on('spellcheck:changed', (_event, preferences: {words?: unknown}) => {
  const added = new Set(Array.isArray(preferences?.words) ? preferences.words.map((word) => String(word).toLowerCase()) : []);
  for (const word of misspelled) if (added.has(word.replace(/\u2019/g, "'").toLowerCase())) misspelled.delete(word);
});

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
  interfaceSize: {
    get: () => ipcRenderer.invoke('interface-size:get'),
    set: (percent: number) => ipcRenderer.invoke('interface-size:set', percent),
    onChange: (callback: Listener<unknown>) => subscribe('interface-size:changed', callback)
  },
  spellCheck: {
    get: () => ipcRenderer.invoke('spellcheck:get'),
    setEnabled: (value: boolean) => ipcRenderer.invoke('spellcheck:set-enabled', value),
    addWord: (word: string) => ipcRenderer.invoke('spellcheck:add-word', word),
    removeWord: (word: string) => ipcRenderer.invoke('spellcheck:remove-word', word),
    suggest: (word: string) => ipcRenderer.invoke('spellcheck:suggest', word),
    setProjectWords: (names: string[]) => ipcRenderer.invoke('spellcheck:set-project-words', names),
    isMisspelled: (word: string) => misspelled.has(word),
    onChange: (callback: Listener<unknown>) => subscribe('spellcheck:changed', callback)
  },
  onLLMChunk: (callback: Listener<{requestId: string; text: string}>) =>
    subscribe('llm:stream:chunk', callback),
  onLLMComplete: (callback: Listener<{requestId: string}>) =>
    subscribe('llm:stream:complete', callback),
  onLLMError: (callback: Listener<{requestId: string; message: string}>) =>
    subscribe('llm:stream:error', callback)
});
