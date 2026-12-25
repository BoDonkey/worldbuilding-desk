// @vitest-environment jsdom
import {afterEach, describe, expect, it, vi} from 'vitest';
import {isMisspelledWord, setSpellCheckState, wordAround} from './spelling';

describe('wordAround', () => {
  it('finds the word under an offset, keeping inner apostrophes', () => {
    const text = 'Sera’s lantern, recieve teh dark.';
    expect(wordAround(text, 2)).toEqual({start: 0, end: 6, word: 'Sera’s'});
    expect(wordAround(text, 18)).toEqual({start: 16, end: 23, word: 'recieve'});
    expect(wordAround(text, 23)).toEqual({start: 16, end: 23, word: 'recieve'});
    expect(wordAround("'teh'", 2)).toEqual({start: 1, end: 4, word: 'teh'});
    expect(wordAround('a , b', 2)).toBeNull();
  });
});

describe('isMisspelledWord', () => {
  afterEach(() => {
    delete window.electronAPI;
    setSpellCheckState({enabled: true, namesReady: true});
  });

  it('asks the desktop checker about a single word, only once spelling is on and the names are in', () => {
    const isMisspelled = vi.fn((word: string) => word === 'recieve');
    window.electronAPI = {spellCheck: {isMisspelled}} as unknown as ElectronAPI;
    setSpellCheckState({enabled: true, namesReady: false});
    expect(isMisspelledWord('recieve')).toBe(false);
    setSpellCheckState({namesReady: true});
    expect(document.documentElement.spellcheck).toBe(true);
    expect(isMisspelledWord('recieve')).toBe(true);
    expect(isMisspelledWord('receive')).toBe(false);
    expect(isMisspelledWord('recieve teh')).toBe(false);
    setSpellCheckState({enabled: false});
    expect(document.documentElement.spellcheck).toBe(false);
    expect(isMisspelledWord('recieve')).toBe(false);
  });

  it('is false in the web build, which has no checker', () => {
    expect(isMisspelledWord('recieve')).toBe(false);
  });
});
