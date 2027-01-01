import fs from 'node:fs';
import path from 'node:path';
import {expect, openFromRail, openSampleProject, test, type Desktop} from './fixtures';

/** The zoom the page is drawn at, from the window itself. */
const zoom = (desktop: Desktop) =>
  desktop.app.evaluate(({BrowserWindow}) => Math.round(BrowserWindow.getAllWindows()[0].webContents.getZoomFactor() * 100));

/** Chooses an item of the View menu, as the author would. */
const chooseZoom = (desktop: Desktop, id: 'zoom-in' | 'zoom-out' | 'zoom-reset') =>
  desktop.app.evaluate(({Menu}, itemId) => Menu.getApplicationMenu()!.getMenuItemById(itemId)!.click(), id);

/** A picture of the window as drawn; Playwright's own screenshots ignore its zoom. */
const picture = async (desktop: Desktop, file: string) => {
  // Let the new size and the button colours finish drawing.
  await desktop.page.waitForTimeout(500);
  const png = await desktop.app.evaluate(async ({BrowserWindow}) =>
    (await BrowserWindow.getAllWindows()[0].webContents.capturePage()).toPNG().toString('base64'));
  fs.writeFileSync(file, Buffer.from(png, 'base64'));
};

test('Interface size scales the window from Settings and the View menu, and survives a restart', async ({desktop}, testInfo) => {
  const {page} = desktop;
  const saved = () => JSON.parse(fs.readFileSync(path.join(desktop.userDataDir, 'interface-size.json'), 'utf8'));
  await openSampleProject(page);
  await openFromRail(page, 'Settings');
  await page.getByText('Reading & Editor', {exact: true}).click();
  const sizes = page.getByRole('group', {name: 'Interface size'});
  const pressed = sizes.locator('button[aria-pressed="true"]');
  await expect(pressed).toHaveText('100%');
  const fullWidth = await page.evaluate(() => window.innerWidth);

  await sizes.getByRole('button', {name: '80%'}).click();
  await expect(pressed).toHaveText('80%');
  await expect.poll(() => zoom(desktop)).toBe(80);
  // A smaller interface leaves room for more of the page.
  await expect.poll(() => page.evaluate(() => window.innerWidth)).toBeGreaterThan(fullWidth * 1.2);
  await picture(desktop, testInfo.outputPath('settings-80.png'));

  // The menu takes the same steps, stops at the end, and Settings follows.
  await chooseZoom(desktop, 'zoom-out');
  await expect.poll(() => zoom(desktop)).toBe(80);
  await chooseZoom(desktop, 'zoom-in');
  await expect(pressed).toHaveText('90%');
  await chooseZoom(desktop, 'zoom-reset');
  await expect(pressed).toHaveText('100%');
  await chooseZoom(desktop, 'zoom-in');
  await chooseZoom(desktop, 'zoom-in');
  await expect(pressed).toHaveText('125%');
  await expect.poll(() => zoom(desktop)).toBe(125);
  expect(saved()).toEqual({percent: 125});

  // It holds after a restart and after a reload.
  await desktop.relaunch();
  expect(await zoom(desktop)).toBe(125);
  expect(await desktop.page.evaluate(() => window.innerWidth)).toBeLessThan(fullWidth * 0.85);
  await desktop.page.reload();
  await expect.poll(() => zoom(desktop)).toBe(125);

  // The smallest window at the largest size is narrow enough for the bottom bar.
  await desktop.app.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows()[0].setSize(1024, 640));
  const bar = desktop.page.getByRole('navigation', {name: 'Mobile navigation'});
  await bar.getByRole('link', {name: 'Workspace'}).click();
  await expect(desktop.page.getByRole('heading', {level: 1, name: 'Writing Workspace'})).toBeVisible();
  await picture(desktop, testInfo.outputPath('workspace-125-smallest.png'));
  expect(desktop.rendererErrors).toEqual([]);
});
