// SPIKE (4.104), not for merge: checks words in the main process with nspell.
import {ipcMain, type BrowserWindow} from 'electron';
import fs from 'node:fs';
import path from 'node:path';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const nspell = require('nspell') as (dictionary: {aff: Buffer; dic: Buffer}) => {correct(word: string): boolean; suggest(word: string): string[]};

const log: {calls: number; words: string[]; misspelt: string[]; loadMs: number; maxCheckMs: number; menus: unknown[]} =
  {calls: 0, words: [], misspelt: [], loadMs: 0, maxCheckMs: 0, menus: []};
(globalThis as unknown as {__spellSpike: typeof log}).__spellSpike = log;

export function setupSpellSpike(getWindow: () => BrowserWindow | null) {
  const started = performance.now();
  const dir = path.dirname(require.resolve('dictionary-en'));
  const speller = nspell({aff: fs.readFileSync(path.join(dir, 'index.aff')), dic: fs.readFileSync(path.join(dir, 'index.dic'))});
  log.loadMs = performance.now() - started;
  ipcMain.handle('spell:check', (_event, words: string[]) => {
    const t = performance.now();
    const misspelt = words.filter((word) => !speller.correct(word));
    log.maxCheckMs = Math.max(log.maxCheckMs, performance.now() - t);
    log.calls += 1;
    log.words.push(...words);
    log.misspelt.push(...misspelt);
    return misspelt;
  });
  ipcMain.handle('spell:suggest', (_event, word: string) => speller.suggest(word).slice(0, 5));
  return (win: BrowserWindow) => {
    win.webContents.on('context-menu', (_event, params) => {
      log.menus.push({misspelledWord: params.misspelledWord, dictionarySuggestions: params.dictionarySuggestions, isEditable: params.isEditable});
    });
    void getWindow;
  };
}
