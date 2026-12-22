import {expect, openSampleProject, test} from './fixtures';

type SpikeLog = {calls: number; words: string[]; misspelt: string[]; loadMs: number; maxCheckMs: number; menus: unknown[]};

test('SPIKE 4.104: the app checker underlines and reports words', async ({desktop}, testInfo) => {
  const {app, page} = desktop;
  await openSampleProject(page);
  const editor = page.locator('.tiptap[contenteditable="true"]');
  await expect(editor).toContainText('The tide went out at four bells');
  // The Getting started panel can cover the editor's middle; focus it directly.
  await editor.focus();
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+ArrowDown' : 'Control+End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Sera will recieve teh lantern tomorow near Grayharbor. ');
  await page.waitForTimeout(2500);
  const read = () => app.evaluate(() => (globalThis as unknown as {__spellSpike: SpikeLog}).__spellSpike);
  const log = await read();
  await editor.screenshot({path: testInfo.outputPath('editor.png')});

  // Right-click the misspelling to see what Chromium reports to the menu.
  const box = await editor.getByText('recieve', {exact: false}).last().boundingBox();
  const word = await page.evaluate(() => {
    document.querySelector('.tiptap p:last-child')?.scrollIntoView({block: 'center'});
    const walker = document.createTreeWalker(document.querySelector('.tiptap')!, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const at = node.textContent!.indexOf('recieve');
      if (at >= 0) {
        const range = document.createRange();
        range.setStart(node, at + 2);
        range.setEnd(node, at + 3);
        const r = range.getBoundingClientRect();
        return {x: r.x + r.width / 2, y: r.y + r.height / 2};
      }
    }
    return null;
  });
  if (word) await page.mouse.click(word.x, word.y, {button: 'right'});
  await page.waitForTimeout(800);
  await page.keyboard.press('Escape');
  const title = page.getByRole('textbox').first();
  await title.scrollIntoViewIfNeeded();
  await title.focus();
  await page.keyboard.press('End');
  await page.keyboard.type(' Recieve');
  await page.waitForTimeout(1500);
  const tb = await title.boundingBox();
  const width = await title.evaluate((el: HTMLInputElement) => {
    const c = document.createElement('canvas').getContext('2d')!;
    c.font = getComputedStyle(el).font;
    return c.measureText(el.value).width - c.measureText('Recieve').width / 2;
  });
  await page.mouse.click(tb!.x + 8 + width, tb!.y + tb!.height / 2, {button: 'right'});
  await page.waitForTimeout(800);
  await page.keyboard.press('Escape');
  await title.screenshot({path: testInfo.outputPath('title.png')});
  const after = await read();
  const suggestions = await app.evaluate(async ({ipcMain}) => {
    void ipcMain;
    return null;
  });
  void suggestions; void box;
  console.log('SPIKE', process.platform, JSON.stringify({
    loadMs: Math.round(log.loadMs), calls: log.calls, maxCheckMs: log.maxCheckMs.toFixed(2),
    misspelt: [...new Set(log.misspelt)], sampleWords: log.words.slice(0, 12), menus: after.menus
  }));
  expect(log.calls).toBeGreaterThan(0);
  expect(log.misspelt).toEqual(expect.arrayContaining(['recieve', 'teh', 'tomorow']));
});
