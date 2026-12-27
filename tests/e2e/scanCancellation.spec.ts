import { expect, test, type Page } from '@playwright/test';
import { EASY, openAim } from './aimMenu';
import { GAME, WORKED, finished, save, withPast } from './progress';
import { gameOnBoard } from './ready';

test.use({ serviceWorkers: 'block', contextOptions: { reducedMotion: 'reduce' } });

/** Keep a search open until another choice cancels it. */
async function searching(page: Page) {
  await page.route('**/effortSearch-*.js', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: `export function findEffort({signal}) {
      return new Promise(resolve => signal.addEventListener('abort', () => resolve(null)));
    }`
  }));
  await withPast(page, {
    settings: { lang: 'en', langNewsSeen: true, personalRating: true, personalAlongside: true },
    lines: finished(Array(21).fill(1550))
  });
  await page.goto('/#p=' + EASY);
  await gameOnBoard(page, EASY);
  const { dialog } = await openAim(page);
  const challenge = dialog.locator('.new-stretch');
  await challenge.click();
  await expect(challenge).toContainText('Stop');
  return { dialog, challenge };
}

test('Camera cancels a challenge and releases permission granted after New closes', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', { value: {
      getUserMedia: () => new Promise((resolve) => {
        window.addEventListener('grant-camera', () => {
          const stream = document.createElement('canvas').captureStream();
          Object.assign(window, { cameraStream: stream });
          resolve(stream);
        }, { once: true });
      })
    } });
  });
  const { dialog, challenge } = await searching(page);
  await dialog.getByRole('button', { name: /^Camera/ }).click();
  await expect(challenge).toContainText('Challenge me');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new Event('grant-camera')));
  await expect.poll(() => page.evaluate(() =>
    (window as unknown as { cameraStream?: MediaStream }).cameraStream?.active
  )).toBe(false);
  expect((await save(page, GAME)).info.puzzle).toBe(EASY);
});

test('the file picker cancels a challenge and a newer challenge cancels the photo read', async ({ page }) => {
  await page.route('**/scanner-*.js', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: `export function scanImage() {
      return new Promise(resolve => {
        window.finishRead = () => resolve({ digits: [...'${WORKED}'].map(c => +c || 0), doubts: [], preview: '' });
      });
    }`
  }));
  const { dialog, challenge } = await searching(page);
  const file = page.waitForEvent('filechooser');
  await dialog.getByRole('button', { name: /^Photo or file/ }).click();
  await expect(challenge).toContainText('Challenge me');
  await (await file).setFiles({ name: 'puzzle.png', mimeType: 'image/png', buffer: Buffer.from('test') });
  await page.waitForFunction(() => 'finishRead' in window);
  await challenge.click();
  await expect(challenge).toContainText('Stop');
  await page.evaluate(() => (window as unknown as { finishRead: () => void }).finishRead());
  await expect(dialog.getByRole('button', { name: /^Photo or file/ })).toBeEnabled();
  await expect(challenge).toContainText('Stop');
  expect((await save(page, GAME)).info.puzzle).toBe(EASY);
});
