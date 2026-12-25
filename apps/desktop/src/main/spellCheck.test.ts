import {mkdtemp, readFile, rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {projectWordsFrom, SpellChecker, SpellCheckPreferenceStore, validAuthorWord} from './spellCheck';
import {fieldMenuTemplate, loadBundledSpeller} from './spellCheckIpc';

// The real bundled dictionary: loading it takes about 40 ms.
const speller = loadBundledSpeller();

describe('SpellChecker', () => {
  it('flags misspellings and accepts dictionary words, numbers and both apostrophes', () => {
    const checker = new SpellChecker(() => speller);
    expect(checker.check(['The', 'lantern', 'recieve', 'teh', 'tomorow', '100', 'don’t', "don't"])).toEqual([
      'recieve',
      'teh',
      'tomorow'
    ]);
  });

  it('accepts the halves of a contraction that Chromium sends apart', () => {
    const checker = new SpellChecker(() => speller);
    expect(checker.check(['doesn', 've', 'll', 'couldn', 'zorbn'])).toEqual(['zorbn']);
  });

  it('checks canon names first, then the author’s words, then the dictionary', () => {
    const checker = new SpellChecker(() => speller);
    expect(checker.check(['Sera', 'Sera’s', 'Grayharbor', 'unstoppered'])).toEqual([
      'Sera',
      'Sera’s',
      'Grayharbor',
      'unstoppered'
    ]);
    checker.setProjectWords(projectWordsFrom(['Sera Kestrel', 'Grayharbor']));
    checker.setAuthorWords(['unstoppered']);
    expect(checker.check(['Sera', 'Sera’s', "Sera's", 'sera', 'Kestrel', 'Grayharbor', 'Unstoppered'])).toEqual([]);
    // Names belong to the open project only.
    checker.setProjectWords([]);
    expect(checker.check(['Sera', 'unstoppered'])).toEqual(['Sera']);
  });

  it('suggests up to five words, and nothing for a word that is correct', () => {
    const checker = new SpellChecker(() => speller);
    expect(checker.suggest('recieve')).toContain('receive');
    expect(checker.suggest('Recieve')).toContain('Receive');
    expect(checker.suggest('teh')[0]).toBe('the');
    expect(checker.suggest('Teh')[0]).toBe('The');
    expect(checker.suggest('teh').length).toBeLessThanOrEqual(5);
    expect(checker.suggest('receive')).toEqual([]);
    checker.setProjectWords(['grayharbor']);
    expect(checker.suggest('Grayharbor')).toEqual([]);
  });

  it('reads the dictionary only when a word is first checked', () => {
    const load = vi.fn(() => speller);
    const checker = new SpellChecker(load);
    checker.setProjectWords(['sera']);
    expect(load).not.toHaveBeenCalled();
    checker.check(['Sera', 'harbor']);
    checker.check(['harbor']);
    expect(load).toHaveBeenCalledTimes(1);
  });
});

describe('projectWordsFrom', () => {
  it('splits names and aliases into lowercase words without possessives', () => {
    expect(projectWordsFrom(['Brannic Halloway', 'the Salt Door', 'Sera’s Ledger', 'Mother-of-Pearl', 7, null])).toEqual([
      'brannic',
      'halloway',
      'the',
      'salt',
      'door',
      'sera',
      'ledger',
      'mother',
      'of',
      'pearl'
    ]);
    expect(projectWordsFrom('Sera')).toEqual([]);
  });
});

describe('validAuthorWord', () => {
  it('takes one word of letters, with apostrophes or hyphens inside', () => {
    expect(validAuthorWord(' Grayharbor ')).toBe('Grayharbor');
    expect(validAuthorWord('aether-oil')).toBe('aether-oil');
    expect(validAuthorWord('Tam’s')).toBe("Tam's");
    expect(validAuthorWord('two words')).toBeNull();
    expect(validAuthorWord('../etc/passwd')).toBeNull();
    expect(validAuthorWord('x'.repeat(65))).toBeNull();
    expect(validAuthorWord(42)).toBeNull();
  });
});

describe('SpellCheckPreferenceStore', () => {
  let directory: string | null = null;
  afterEach(async () => {
    if (directory) await rm(directory, {recursive: true, force: true});
    directory = null;
  });

  it('is on with no words until changed, and keeps words sorted and distinct', async () => {
    directory = await mkdtemp(path.join(os.tmpdir(), 'spell-'));
    const store = new SpellCheckPreferenceStore({directory});
    expect(await store.load()).toEqual({enabled: true, words: []});
    await store.addWord('Wardlight');
    await store.addWord('aether');
    await store.addWord('wardlight');
    expect((await store.setEnabled(false)).words).toEqual(['aether', 'Wardlight']);

    const reloaded = new SpellCheckPreferenceStore({directory});
    expect(await reloaded.load()).toEqual({enabled: false, words: ['aether', 'Wardlight']});
    expect((await reloaded.removeWord('WARDLIGHT')).words).toEqual(['aether']);
    expect(JSON.parse(await readFile(path.join(directory, 'spell-check.json'), 'utf8'))).toEqual({
      enabled: false,
      words: ['aether']
    });
  });

  it('drops anything in the file that is not a valid word', async () => {
    directory = await mkdtemp(path.join(os.tmpdir(), 'spell-'));
    const {writeFile} = await import('node:fs/promises');
    await writeFile(path.join(directory, 'spell-check.json'), JSON.stringify({enabled: 'yes', words: ['ok', 3, 'two words']}));
    expect(await new SpellCheckPreferenceStore({directory}).load()).toEqual({enabled: true, words: ['ok']});
  });
});

describe('fieldMenuTemplate', () => {
  const flags = {canCut: true, canCopy: true, canPaste: false, canSelectAll: true};
  const actions = (enabled = true) => ({
    enabled,
    suggest: (word: string) => (word === 'teh' ? ['the', 'ten'] : []),
    replace: vi.fn(),
    addWord: vi.fn()
  });

  it('puts suggestions and Add to dictionary above Cut, Copy, Paste for a misspelled word', () => {
    const handlers = actions();
    const template = fieldMenuTemplate({isEditable: true, misspelledWord: 'teh', editFlags: flags}, handlers);
    expect(template.map((item) => item.label ?? item.role ?? item.type)).toEqual([
      'the',
      'ten',
      'Add to dictionary',
      'separator',
      'cut',
      'copy',
      'paste',
      'separator',
      'selectAll'
    ]);
    expect(template.find((item) => item.role === 'paste')?.enabled).toBe(false);
    (template[0].click as () => void)();
    expect(handlers.replace).toHaveBeenCalledWith('the');
    (template[2].click as () => void)();
    expect(handlers.addWord).toHaveBeenCalledWith('teh');
  });

  it('says when there is no suggestion, and shows only editing when spelling is off or the word is fine', () => {
    const none = fieldMenuTemplate({isEditable: true, misspelledWord: 'qzx', editFlags: flags}, actions());
    expect(none[0]).toMatchObject({label: 'No suggestions', enabled: false});
    const off = fieldMenuTemplate({isEditable: true, misspelledWord: 'teh', editFlags: flags}, actions(false));
    expect(off.map((item) => item.role ?? item.type)).toEqual(['cut', 'copy', 'paste', 'separator', 'selectAll']);
    expect(fieldMenuTemplate({isEditable: false, misspelledWord: 'teh', editFlags: flags}, actions())).toEqual([]);
  });
});
