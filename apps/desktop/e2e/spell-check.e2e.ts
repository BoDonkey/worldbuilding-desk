import fs from 'node:fs';
import path from 'node:path';
import type {Page} from '@playwright/test';
import {expect, openFromRail, openSampleProject, test} from './fixtures';

/** The part of the preload's spell-check bridge the test calls. */
interface SpellBridge {
  isMisspelled(word: string): boolean;
  get(): Promise<{enabled: boolean; words: string[]}>;
  suggest(word: string): Promise<string[]>;
}

const mod = process.platform === 'darwin' ? 'Meta' : 'Control';

/** What the checker reported for a word in the page (the preload's record). */
function misspelled(page: Page, word: string): Promise<boolean> {
  return page.evaluate(
    (w) => (window as unknown as {electronAPI: {spellCheck: SpellBridge}}).electronAPI.spellCheck.isMisspelled(w),
    word
  );
}

function suggestions(page: Page, word: string): Promise<string[]> {
  return page.evaluate(
    (w) => (window as unknown as {electronAPI: {spellCheck: SpellBridge}}).electronAPI.spellCheck.suggest(w),
    word
  );
}

/** Right-clicks the middle of the last occurrence of `word` in the manuscript. */
async function rightClickWord(page: Page, word: string): Promise<void> {
  const point = await page.evaluate((target) => {
    const walker = document.createTreeWalker(document.querySelector('.tiptap')!, NodeFilter.SHOW_TEXT);
    let found: {x: number; y: number} | null = null;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const at = node.textContent!.lastIndexOf(target);
      if (at < 0) continue;
      const range = document.createRange();
      range.setStart(node, at + 1);
      range.setEnd(node, at + 2);
      // Scroll the word itself, not its paragraph, to the middle of the editor.
      let scroller: HTMLElement | null = node.parentElement;
      while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
      if (scroller) {
        const view = scroller.getBoundingClientRect();
        scroller.scrollTop += range.getBoundingClientRect().top - view.top - view.height / 2;
      }
      const box = range.getBoundingClientRect();
      found = {x: box.x + box.width / 2, y: box.y + box.height / 2};
    }
    return found;
  }, word);
  expect(point, `"${word}" is in the manuscript`).not.toBeNull();
  await page.mouse.click(point!.x, point!.y, {button: 'right'});
}

/** Puts the caret at the end of the scene, as a click there would. */
async function caretToEnd(page: Page): Promise<void> {
  await page.evaluate(() => {
    const paragraphs = document.querySelectorAll('.tiptap p');
    const last = paragraphs[paragraphs.length - 1];
    window.getSelection()?.collapse(last, last.childNodes.length);
  });
}

/*
 * Chromium checks the whole scene when the author clicks into the editor, and
 * after that only text that changes. The test works the same way: clicks,
 * typing, and the menu, never a script focus.
 */
test('the app checks spelling in a scene: suggestions, canon names, Add to dictionary, and the setting', async ({desktop}, testInfo) => {
  const {page} = desktop;
  const systemWordsBefore = await desktop.app.evaluate(({session}) => session.defaultSession.listWordsInSpellCheckerDictionary());
  await openSampleProject(page);
  const editor = page.locator('.tiptap[contenteditable="true"]');
  await expect(editor).toContainText('The tide went out at four bells');
  // The Getting started panel can cover the editor.
  await page.getByRole('button', {name: 'Dismiss'}).click();
  await editor.click();
  // The sample has no World Bible records yet, so its names are words like any other.
  await expect.poll(() => misspelled(page, 'Halloway')).toBe(true);
  await expect.poll(() => misspelled(page, 'Grayharbor')).toBe(true);
  expect(await misspelled(page, 'cliff')).toBe(false);
  await caretToEnd(page);
  await page.keyboard.press('Enter');
  await page.keyboard.type('She will recieve teh lantern tomorow. ');
  await expect.poll(() => misspelled(page, 'recieve')).toBe(true);
  await expect.poll(() => misspelled(page, 'teh')).toBe(true);
  await editor.screenshot({path: testInfo.outputPath('spelling-underlines.png')});

  // A suggestion replaces the word in one step that Undo takes back.
  await rightClickWord(page, 'recieve');
  const spelling = page.getByRole('group', {name: 'Spelling of recieve'});
  await expect(spelling.getByRole('button', {name: 'receive', exact: true})).toBeVisible();
  await page.screenshot({path: testInfo.outputPath('spelling-menu.png')});
  await spelling.getByRole('button', {name: 'receive', exact: true}).click();
  await expect(editor).toContainText('She will receive teh lantern');
  await page.keyboard.press(`${mod}+Z`);
  await expect(editor).toContainText('She will recieve teh lantern');

  // Add to dictionary keeps the word in the app's list, not the system's,
  // and the word loses its underline.
  await rightClickWord(page, 'teh');
  const tehMenu = page.getByRole('group', {name: 'Spelling of teh'});
  await expect(tehMenu.getByRole('button').first()).toHaveText('the');
  await tehMenu.getByRole('button', {name: 'Add to dictionary'}).click();
  await expect.poll(() => misspelled(page, 'teh')).toBe(false);
  await expect(editor).toContainText('She will recieve teh lantern tomorow.');
  const saved = () => JSON.parse(fs.readFileSync(path.join(desktop.userDataDir, 'spell-check.json'), 'utf8'));
  expect(saved()).toEqual({enabled: true, words: ['teh']});
  expect(await desktop.app.evaluate(({session}) => session.defaultSession.listWordsInSpellCheckerDictionary())).toEqual(
    systemWordsBefore
  );

  // Grayharbor becomes a World Bible record, so the checker accepts it.
  await rightClickWord(page, 'Grayharbor');
  await expect(page.getByRole('group', {name: 'Spelling of Grayharbor'})).toBeVisible();
  await page.getByRole('button', {name: 'Add to World'}).click();
  const typeSelect = page.getByRole('combobox', {name: 'World Bible type'});
  const location = await typeSelect.locator('option').filter({hasText: /location|place/i}).first().getAttribute('value');
  await typeSelect.selectOption(location!);
  await page.getByRole('button', {name: /^Create/}).click();
  await expect.poll(() => suggestions(page, 'Grayharbor')).toEqual([]);

  // After a restart the names arrive before the scene is checked.
  await page.getByRole('button', {name: 'Save now'}).click();
  await expect(page.getByText(/Saved at/)).toBeVisible();
  await desktop.relaunch();
  const next = desktop.page;
  await next.getByRole('link', {name: 'Projects'}).first().click();
  await expect(next.getByText('The Emberglass Key (Sample)').first()).toBeVisible();
  await next.getByRole('link', {name: 'Workspace'}).first().click();
  const reopened = next.locator('.tiptap[contenteditable="true"]');
  await expect(reopened).toContainText('She will recieve teh lantern');
  await reopened.click();
  await expect.poll(() => misspelled(next, 'Halloway')).toBe(true);
  expect(await misspelled(next, 'Grayharbor')).toBe(false);
  expect(await misspelled(next, 'teh')).toBe(false);
  await expect.poll(() => misspelled(next, 'recieve')).toBe(true);
  await reopened.screenshot({path: testInfo.outputPath('spelling-after-restart.png')});

  // Settings → Reading & Editor lists the word and turns checking off.
  await openFromRail(next, 'Settings');
  await next.getByText('Reading & Editor', {exact: true}).click();
  const checkSpelling = next.getByRole('checkbox', {name: 'Check spelling'});
  await expect(checkSpelling).toBeChecked();
  await next.getByText('Words you added (1)').click();
  await expect(next.getByRole('button', {name: 'Remove teh'})).toBeVisible();
  await checkSpelling.uncheck();
  await expect.poll(() => next.evaluate(() => document.documentElement.spellcheck)).toBe(false);
  await expect.poll(saved).toEqual({enabled: false, words: ['teh']});
  expect(desktop.rendererErrors).toEqual([]);
});
