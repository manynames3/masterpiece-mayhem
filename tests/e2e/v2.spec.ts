import { expect, test, type Page } from '@playwright/test';

/** Drag across the painting; points are fractions of it. */
async function drag(page: Page, pts: [number, number][]) {
  const r = (await page.locator('.stage').boundingBox())!;
  const at = ([x, y]: [number, number]) => [r.x + x * r.width, r.y + y * r.height] as const;
  await page.mouse.move(...at(pts[0])); await page.mouse.down();
  for (const p of pts.slice(1)) await page.mouse.move(...at(p), { steps: 14 });
  await page.mouse.up();
}
const alpha = (page: Page, sel: string, x: number, y: number) => page.locator(sel).evaluate((c: HTMLCanvasElement, [px, py]) => c.getContext('2d')!.getImageData(px, py, 1, 1).data[3], [x, y]);

test('v2: rub, reveal, paint, laugh, peel', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/v2.html');

  // rubbing really removes dirt, and enough rubbing finishes the job
  await expect(page.locator('.hint')).toHaveText('Rub the dirt off');
  await page.waitForTimeout(900); // the opening demo wipe
  expect(await alpha(page, 'canvas.top', 500, 900)).toBeGreaterThan(200);
  const next = page.getByRole('button', { name: 'Eww' });
  for (let y = 0.05; y < 1 && !(await next.isVisible()); y += 0.08) await drag(page, [[0.02, y], [0.98, y]]);
  await next.click();

  // the lamp finds the curtain
  const paint = page.getByRole('button', { name: 'Now let me paint' });
  for (let y = 0.1; y < 1 && !(await paint.isVisible()); y += 0.15) await drag(page, [[0.03, y], [0.97, y]]);
  await expect(page.locator('.card')).toContainText('green curtain');
  await paint.click();
  await page.waitForTimeout(900); // zoom in

  // finger paint, undo, done
  const done = page.getByRole('button', { name: 'Done' });
  await expect(done).toBeDisabled();
  await page.getByRole('button', { name: 'red' }).click();
  await drag(page, [[0.4, 0.5], [0.5, 0.52]]);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(done).toBeDisabled();
  for (const y of [0.38, 0.42, 0.46, 0.5]) await drag(page, [[0.38, y], [0.5, y + 0.01]]);
  await done.click();
  await expect(page.locator('.card')).toContainText('Finger on plastic');

  // she sneezes by herself, then giggles when poked
  await expect(page.locator('.yell')).toHaveText('ACHOO!', { timeout: 10_000 });
  await expect(async () => { await page.locator('.stage').click(); await expect(page.locator('.yell')).toHaveText('Hee hee!', { timeout: 300 }); }).toPass({ timeout: 10_000 });

  // the newspaper is a real picture
  await page.getByRole('button', { name: 'Read the news' }).click();
  await expect.poll(() => page.locator('.paper img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(1080);
  await page.getByRole('button', { name: 'Close' }).click();

  // the promise: the silly face comes off and the original is untouched
  await page.getByRole('button', { name: 'Peel it off' }).click();
  await expect(page.locator('.card')).toContainText('It comes off');
  await expect(page.locator('.sheet')).toBeHidden();
  await expect(page.locator('.stage > img')).toHaveAttribute('src', /clean/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('v2: can be finished without drawing at all', async ({ page }) => {
  await page.goto('/v2.html');
  for (const name of ['Clean it for me', 'Eww. What next?', 'Show me', 'Now let me paint', 'Let Pip paint it']) await page.getByRole('button', { name }).press('Enter');
  await expect(page.getByRole('button', { name: 'Read the news' })).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('.card')).toContainText('Pip');
});

test('v2: Mona Lisa, then the next painting, then the big game', async ({ page }) => {
  const press = (name: string) => page.getByRole('button', { name }).click();
  /** clean, look, let Pip paint, peel */
  const round = async (react: string) => { for (const b of ['Clean it for me', react, 'Show me', 'Now let me paint', 'Let Pip paint it', 'Peel it off']) await press(b); };
  await page.goto('/v2.html?p=mona');
  await press('Clean it for me'); await press('Wow');
  // the lamp has to find her face: lighting up her sleeve is not enough
  await page.waitForTimeout(300);
  await drag(page, [[0.2, 0.9], [0.8, 0.9]]);
  await expect(page.getByRole('button', { name: 'Show me' })).toBeVisible();
  await drag(page, [[0.3, 0.2], [0.62, 0.2], [0.62, 0.35], [0.3, 0.35]]);
  await expect(page.locator('.card')).toContainText('eyebrows');
  for (const b of ['Now let me paint', 'Let Pip paint it', 'Peel it off', 'Next painting']) await press(b);
  await expect(page.locator('.card')).toContainText('Pearl Earring');
  await round('Eww');
  await page.getByRole('link', { name: 'Play the big game' }).click();
  await page.getByTestId('open-v2').click();
  await expect(page.locator('.card')).toContainText('Pearl Earring');
});

test('v2: says so when a picture will not load', async ({ page }) => {
  await page.route('**/art/v2/pearl/clean.jpg', (r) => r.abort());
  await page.goto('/v2.html');
  await expect(page.locator('.card')).toContainText('No picture');
  await page.unroute('**/art/v2/pearl/clean.jpg');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.locator('.hint')).toHaveText('Rub the dirt off');
});

test('v2: reads the words out loud when asked', async ({ page }) => {
  await page.addInitScript(() => { const said: string[] = []; Object.assign(window, { said }); window.speechSynthesis.speak = (u) => { said.push(u.text); }; });
  await page.goto('/v2.html');
  const said = () => page.evaluate(() => (window as unknown as { said: string[] }).said.join(' | '));
  await page.getByRole('button', { name: 'Clean it for me' }).click();
  await expect(page.locator('.card')).toContainText('So clean!');
  expect(await said()).toBe('');
  await page.getByRole('button', { name: 'Read to me' }).click();
  expect(await said()).toContain('So clean!');
  await page.getByRole('button', { name: 'Eww' }).click();
  await expect.poll(said).toContain('The dark wall has a secret.');
});

test('v2: fits a phone held sideways', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 });
  await page.goto('/v2.html');
  for (const b of ['Clean it for me', 'Eww', 'Show me', 'Now let me paint', 'Let Pip paint it', 'Read the news']) {
    const btn = page.getByRole('button', { name: b }); await btn.waitFor();
    const r = (await btn.boundingBox())!, f = (await page.locator('.frame').boundingBox())!;
    expect(r.y + r.height).toBeLessThanOrEqual(360); expect(f.y).toBeGreaterThanOrEqual(0); expect(f.y + f.height).toBeLessThanOrEqual(360); expect(f.height).toBeGreaterThan(280);
    await btn.click();
  }
});
