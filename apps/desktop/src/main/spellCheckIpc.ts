import {BrowserWindow, ipcMain, Menu, type MenuItemConstructorOptions, type WebContents} from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import nspell from 'nspell';
import {
  projectWordsFrom,
  SpellChecker,
  validAuthorWord,
  type Speller,
  type SpellCheckPreferences,
  type SpellCheckPreferenceStore
} from './spellCheck';

/** At most this many words in one check from Chromium. */
const MAX_BATCH = 1_000;
const MAX_CHECKED_LENGTH = 128;

/** Reads the bundled English dictionary (SCOWL, MIT and BSD; its license ships beside it). */
export function loadBundledSpeller(): Speller {
  const directory = path.dirname(require.resolve('dictionary-en'));
  return nspell({
    aff: fs.readFileSync(path.join(directory, 'index.aff')),
    dic: fs.readFileSync(path.join(directory, 'index.dic'))
  });
}

/** Words from Chromium: strings of a sane length only. */
function checkedWords(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, MAX_BATCH)
    .filter((word): word is string => typeof word === 'string' && word.length <= MAX_CHECKED_LENGTH);
}

/** The editing part of a right-click on a text field, as the menu needs it. */
export interface FieldContextMenu {
  isEditable: boolean;
  misspelledWord: string;
  editFlags: {canCut: boolean; canCopy: boolean; canPaste: boolean; canSelectAll: boolean};
}

/**
 * The native menu for a right-click in a text field the renderer left alone:
 * the app's suggestions and Add to dictionary for a misspelled word, then
 * Cut, Copy, Paste, and Select All. Nothing for text that cannot be edited.
 */
export function fieldMenuTemplate(
  params: FieldContextMenu,
  actions: {
    enabled: boolean;
    suggest: (word: string) => string[];
    replace: (suggestion: string) => void;
    /** Saves the word, then replaces it with itself so Chromium checks it again. */
    addWord: (word: string) => void;
  }
): MenuItemConstructorOptions[] {
  if (!params.isEditable) return [];
  const items: MenuItemConstructorOptions[] = [];
  const word = actions.enabled ? params.misspelledWord.trim() : '';
  if (word) {
    const suggestions = actions.suggest(word);
    if (suggestions.length === 0) items.push({label: 'No suggestions', enabled: false});
    for (const suggestion of suggestions) {
      items.push({label: suggestion, click: () => actions.replace(suggestion)});
    }
    items.push({label: 'Add to dictionary', click: () => actions.addWord(word)});
    items.push({type: 'separator'});
  }
  items.push(
    {role: 'cut', enabled: params.editFlags.canCut},
    {role: 'copy', enabled: params.editFlags.canCopy},
    {role: 'paste', enabled: params.editFlags.canPaste},
    {type: 'separator'},
    {role: 'selectAll', enabled: params.editFlags.canSelectAll}
  );
  return items;
}

export interface SpellCheckService {
  checker: SpellChecker;
  /** Adds the native text-field menu to a window. */
  attachWindow: (win: BrowserWindow) => void;
}

/**
 * Registers the `spellcheck:*` channels. Every change to the preferences is
 * sent to each window as `spellcheck:changed`, so Settings stays current and
 * the renderer can redraw the underlines.
 */
export function setupSpellCheckHandlers(
  store: SpellCheckPreferenceStore,
  loadSpeller: () => Speller = loadBundledSpeller
): SpellCheckService {
  const checker = new SpellChecker(loadSpeller);
  const enabled = () => store.get().enabled;
  void store.whenLoaded().then((preferences) => checker.setAuthorWords(preferences.words));

  const changed = (preferences: SpellCheckPreferences) => {
    checker.setAuthorWords(preferences.words);
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) win.webContents.send('spellcheck:changed', preferences);
    }
    return preferences;
  };
  const addWord = async (value: unknown) => {
    const word = validAuthorWord(value);
    return word ? changed(await store.addWord(word)) : store.get();
  };

  ipcMain.handle('spellcheck:check', async (_event, words: unknown) => {
    await store.whenLoaded();
    return enabled() ? checker.check(checkedWords(words)) : [];
  });
  ipcMain.handle('spellcheck:suggest', (_event, word: unknown) =>
    typeof word === 'string' && word.length <= MAX_CHECKED_LENGTH ? checker.suggest(word) : []
  );
  ipcMain.handle('spellcheck:get', () => store.whenLoaded());
  ipcMain.handle('spellcheck:set-enabled', async (_event, value: unknown) =>
    typeof value === 'boolean' ? changed(await store.setEnabled(value)) : store.get()
  );
  ipcMain.handle('spellcheck:add-word', (_event, word: unknown) => addWord(word));
  ipcMain.handle('spellcheck:remove-word', async (_event, word: unknown) =>
    typeof word === 'string' ? changed(await store.removeWord(word)) : store.get()
  );
  ipcMain.handle('spellcheck:set-project-words', (_event, names: unknown) => {
    checker.setProjectWords(projectWordsFrom(names));
  });

  const attachWindow = (win: BrowserWindow) => {
    const contents: WebContents = win.webContents;
    contents.on('context-menu', (_event, params) => {
      const template = fieldMenuTemplate(params, {
        enabled: enabled(),
        suggest: (word) => checker.suggest(word),
        replace: (suggestion) => contents.replaceMisspelling(suggestion),
        addWord: (word) =>
          void addWord(word).then(() => {
            if (!contents.isDestroyed()) contents.replaceMisspelling(word);
          })
      });
      if (template.length > 0) Menu.buildFromTemplate(template).popup({window: win});
    });
  };

  return {checker, attachWindow};
}
