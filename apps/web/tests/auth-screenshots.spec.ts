import { test, expect, type Page } from '@playwright/test';
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fulfillJson, installAuthenticatedUserApiMocks, seedAuthenticatedUserSession } from './fixtures/authenticatedUserSession';
import { installUserExperienceFixtures, reviewListings, reviewUser, reviewBusiness } from './fixtures/userExperience';
import { BRAND_ID, MODEL_ID } from './postAdCatalogFixtures';
import { observeReviewPerformance, captureReviewMetrics } from './helpers/reviewPerformance';
const phase = process.env.UI_CAPTURE_PHASE ?? 'review';
// Hide only the Next development indicator in evidence images. Keep app overlays visible.
const captureOptions = { caret: 'initial', style: 'nextjs-portal { visibility: hidden !important }' } as const;
const evidenceRoot = process.env.UI_UX_EVIDENCE_DIR;
const output = path.join(evidenceRoot ?? '', phase);

async function waitForAnimations() {
  await Promise.allSettled(document.getAnimations().filter(a => a.effect?.getComputedTiming().endTime !== Infinity).map(a => a.finished));
}
async function saveScreenshot(page: Page, file: string, fullPage = true) {
  const png = await page.screenshot({ fullPage, ...captureOptions });
  const { channels } = await sharp(png).stats();
  const visible = channels[3]?.max !== 0 && channels.slice(0, 3).some(({ min, max }) => min !== max);
  expect(visible, `Transparent or uniform screenshot: ${file}`).toBe(true);
  await fs.writeFile(file, png);
}
async function userRoutes(directory: string): Promise<string[]> {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.filter(entry => entry.isDirectory() && entry.name !== 'api')
    .map(entry => userRoutes(path.join(directory, entry.name))));
  return [...nested.flat(), ...(entries.some(entry => entry.name === 'page.tsx') ? [directory] : [])];
}
function fixturePath(directory: string) {
  const route = directory.split('/src/app')[1]!.replace(/\/\([^/]+\)/g, '') || '/';
  const listing = route.includes('spare') ? reviewListings[2]! : route.includes('service') ? reviewListings[1]! : reviewListings[0]!;
  const slug = route.startsWith('/brands') ? `apple-${BRAND_ID}` : route.startsWith('/models') ? `iphone-14-${MODEL_ID}`
    : route.startsWith('/business') ? `ui-review-repairs-${reviewBusiness.id}` : `${listing.seoSlug}-${listing.id}`;
  return route.replace('[slug]', slug).replace('[category]', 'smartphones')
    .replace('[conversationId]', '64b0000000000000000000dd')
    .replace('[id]', route.startsWith('/seller') ? `ui-review-seller-${reviewUser.id}` : listing.id);
}

test('capture fixture-backed user route visual inventory', async ({ page, context }, testInfo) => {
  test.skip(!evidenceRoot, 'Set UI_UX_EVIDENCE_DIR to retain the explicit visual audit evidence.');
  test.setTimeout(600_000);
  await seedAuthenticatedUserSession(context);
  await installUserExperienceFixtures(page);
  await observeReviewPerformance(page);
  await fs.mkdir(output, { recursive: true });
  const records: unknown[] = [];
  const directories = await userRoutes(path.resolve('src/app'));
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    for (const directory of directories) {
      const route = fixturePath(directory);
      if (process.env.UI_CAPTURE_ROUTES && !process.env.UI_CAPTURE_ROUTES.split(',').includes(route)) continue;
      pageErrors.length = 0;
      const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
      if (await page.locator('#header-desktop-search').count()) {
        await expect(page.locator('header [aria-label="Open account menu"]')).toBeAttached();
      }
      await page.locator('body').waitFor({ state: 'visible' });
      if (route.startsWith('/seller/')) await expect(page.getByRole('heading', { level: 1, name: reviewUser.name })).toBeVisible();
      const ready = await expect.poll(() => page.locator('main h1, main h2, main h3, main button, main input, [role="dialog"] h2, .chat-input').count(), { timeout: 8000 }).toBeGreaterThan(0).then(() => true).catch(() => false);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('body')).not.toBeEmpty();
      // Let request-driven UI settle, without waiting on persistent chat connections.
      await expect.poll(() => page.locator('[data-slot="skeleton"]').count(), { timeout: 1500 }).toBe(0).catch(() => undefined);
      await page.evaluate(waitForAnimations);
      const metrics = await captureReviewMetrics(page);
      if (process.env.UI_REVIEW_PHOTOS) {
        expect.soft(metrics.images.filter(img => !img.sourceWidth), route).toEqual([]);
        expect.soft(metrics.images.filter(img => reviewListings.some(item => item.images.includes(new URL(img.src).pathname))), route).toEqual([]);
        if (route === '/' || route === '/search') {
          const cards = metrics.images.filter(img => img.src.includes('/_next/image') && reviewListings.some(item => item.images.includes(new URL(img.src).searchParams.get('url')!)));
          expect.soft(cards.length, route).toBeGreaterThan(0);
          for (const img of cards) expect.soft(Number(new URL(img.src).searchParams.get('w')), route).toBe(img.candidate);
        }
      }
      const filename = `${route.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'home'}-${width}.png`;
      await saveScreenshot(page, path.join(output, filename));
      expect.soft(ready, route).toBe(true);
      expect.soft(response?.ok(), route).toBe(true);
      expect.soft(metrics.scrollWidth, route).toBeLessThanOrEqual(metrics.width);
      expect.soft(pageErrors, route).toEqual([]);
      records.push({ ready, requestedRoute: route, status: response?.status(), ...metrics, pageErrors: [...pageErrors], screenshot: filename, fixture: true });
      await fs.writeFile(path.join(output, 'route-inventory.json'), JSON.stringify(records, null, 2));
    }
  }
  await testInfo.attach('fixture-route-inventory', { body: Buffer.from(JSON.stringify(records)), contentType: 'application/json' });
});

test('capture touch journeys and discovery state transitions', async ({ browser }, testInfo) => {
  test.skip(!evidenceRoot, 'Explicit visual evidence destination required.');
  test.setTimeout(90_000);
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await seedAuthenticatedUserSession(context);
  const page = await context.newPage();
  await installUserExperienceFixtures(page);
  await fs.mkdir(output, { recursive: true });
  const capture = async (name: string) => {
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(waitForAnimations);
    await saveScreenshot(page, path.join(output, `journey-${name}.png`));
  };
  await page.goto('/');
  const shortcuts = page.getByRole('button', { name: 'More actions' });
  await expect(shortcuts).toBeVisible();
  await shortcuts.tap();
  await capture('shortcuts-open');
  await page.keyboard.press('Escape');
  if (phase === 'after') await expect(shortcuts).toBeFocused();
  const menuClosed = await shortcuts.getAttribute('aria-expanded') === 'false';
  if (phase === 'after') expect(menuClosed).toBe(true);
  await page.goto(`/ads/${reviewListings[0]!.seoSlug}-${reviewListings[0]!.id}`);
  const image = page.getByRole('button', { name: /^View fullscreen photo/ });
  await expect(image).toBeVisible();
  await image.tap();
  const gallery = page.getByRole('dialog', { name: /^Fullscreen image gallery/ });
  await expect(gallery).toBeVisible();
  await capture('gallery');
  await gallery.getByRole('button', { name: 'Zoom in', exact: true }).first().tap();
  await capture('gallery-zoom');
  if (phase === 'after') {
    const zoom = gallery.getByRole('button', { name: 'Zoom photo' });
    await expect(zoom).toHaveAttribute('aria-pressed', 'true');
    await zoom.press('Space');
    await expect(zoom).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('ArrowRight');
    await expect(gallery.getByText('Image 2 of 2')).toBeAttached();
  }
  await page.keyboard.press('Escape');
  await expect(gallery).toBeHidden();
  if (phase === 'after') await expect(image).toBeFocused();
  let mode: 'populated' | 'loading' | 'empty' | 'error' = 'loading';
  let release: () => void = () => undefined;
  const held = new Promise<void>(resolve => { release = resolve; });
  await page.route(/\/api\/v1\/listings\?/, async route => {
    if (mode === 'loading') await held;
    if (mode === 'error') return route.fulfill({ status: 503, json: { success: false, message: 'Synthetic listing failure' } });
    if (mode === 'empty') return route.fulfill({ json: { success: true, data: [], pagination: { page: 1, limit: 20, total: 0 } } });
    return route.fallback();
  });
  await page.goto('/search?q=fixture-loading');
  await expect(page.locator('main')).toBeVisible();
  await capture('browse-loading');
  mode = 'empty'; release();
  await expect(page.getByRole('heading', { name: /^No (listings|results)/ })).toBeVisible();
  await capture('browse-empty');
  mode = 'error';
  await page.goto('/search?q=fixture-error');
  await expect.poll(() => page.locator('main').innerText()).toMatch(/Failed to load|No (listings|results)/);
  await page.waitForLoadState('networkidle');
  await capture('browse-error');
  const retry = page.getByRole('button', { name: 'Retry', exact: true });
  const hasRetry = await retry.isVisible();
  if (phase === 'after') expect(hasRetry).toBe(true);
  mode = 'populated';
  if (hasRetry) await retry.tap(); else await page.goto('/search?q=fixture-recovery');
  await expect(page.getByRole('article').first()).toBeVisible();
  await capture('browse-recovered');
  if (phase === 'after') {
    const cards = page.getByRole('article');
    const first = await cards.nth(0).boundingBox();
    expect((await cards.nth(1).boundingBox())?.y).toBe(first?.y);
    await page.getByRole('button', { name: 'Switch to list view' }).tap();
    await expect(page.getByRole('button', { name: 'Switch to grid view' })).toBeVisible();
    expect((await cards.nth(1).boundingBox())!.y).toBeGreaterThan(first!.y);
    await capture('browse-list');
    await page.getByRole('button', { name: 'Switch to grid view' }).tap();
  }
  await page.goto('/account/profile');
  await expect(page.getByRole('textbox', { name: /Full name/ })).toBeVisible();
  await capture('profile');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('article').first()).toBeVisible();
  const motion = await page.locator('article, article *').evaluateAll(nodes => nodes.filter(el => {
    const style = getComputedStyle(el);
    return [style.transitionDuration, style.animationDuration].some(list => list.split(',').some(t => parseFloat(t) > 0));
  }).length);
  if (phase === 'after') expect(motion).toBe(0);
  await fs.writeFile(path.join(output, 'journey-results.json'), JSON.stringify({ fixture: true, touchEmulated: true, menuClosed, hasRetry, motion }, null, 2));
  await testInfo.attach('journey-results', { body: JSON.stringify({ menuClosed, hasRetry, motion }), contentType: 'application/json' });
  await context.close();
});

test('Auth and capture account pages', async ({ page }) => {
  test.skip(Boolean(evidenceRoot), 'Covered by route inventory.');
  await seedAuthenticatedUserSession(page.context());
  await installAuthenticatedUserApiMocks(page);
  await page.route(/\/api\/v1\/notifications(\?.*)?$/, route => fulfillJson(route, { success: true, data: { items: [], total: 0 } }));
  await page.route(/\/api\/v1\/chat\/list(\?.*)?$/, route => fulfillJson(route, { success: true, data: { conversations: [], total: 0 } }));

  await page.goto('/account/settings', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Notification Settings' }).first()).toBeVisible({ timeout: 20_000 });
  await saveScreenshot(page, 'playwright-account-settings.png');

  await page.goto('/account/profile', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('textbox', { name: /Full name/ })).toBeVisible({ timeout: 20_000 });
  await saveScreenshot(page, 'playwright-account-profile.png');
});

test('mobile browse grid, navigation and scroll diagnostics', async ({ page, context }) => {
  test.skip(!evidenceRoot, 'Requires local visual fixtures.');
  await seedAuthenticatedUserSession(context);
  await installUserExperienceFixtures(page);
  await fs.mkdir(output, { recursive: true });
  await page.goto('/search');
  const more = page.getByRole('button', { name: 'More actions' });
  await expect(more).toBeVisible();
  await expect(page.getByRole('article').nth(1)).toBeVisible();
  const samples = [];
  for (const width of [320, 360, 390, 430, 768]) {
    await page.setViewportSize({ width, height: 640 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await saveScreenshot(page, path.join(output, 'browse-' + width + '.png'), false);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    if (width === 768) {
      const search = await page.locator('#header-desktop-search').boundingBox();
      expect(search!.width).toBeGreaterThanOrEqual(160);
    }
    if (width < 768) {
      const nav = await page.getByRole('navigation', { name: 'Mobile footer navigation' }).boundingBox();
      expect((await more.boundingBox())!.x).toBeGreaterThanOrEqual(nav!.x + nav!.width - 1);
    }
    const times = await page.evaluate(async () => {
      const frames: number[] = [];
      for (let i = 0; i <= 30; i++) {
        frames.push(await new Promise<number>(resolve => requestAnimationFrame(resolve)));
        window.scrollTo(0, i * 10);
      }
      const intervals = frames.slice(1).map((t, i) => t - frames[i]!).sort((a, b) => a - b);
      return { scrollY, p95ms: intervals[28], framesOver50ms: intervals.filter(t => t > 50).length };
    });
    samples.push({ width, ...times });
  }
  await fs.writeFile(path.join(output, 'scroll.json'), JSON.stringify(samples, null, 2));
});

test('Home category label stays on one line after rotation', async ({ page }) => {
  await installUserExperienceFixtures(page);
  await page.goto('/');
  const label = page.getByRole('link', { name: 'Browse Smartphones' }).locator('span');
  for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(viewport);
    await page.evaluate(() => document.fonts.ready);
    expect(await label.evaluate(el => el instanceof HTMLElement && el.offsetHeight <= Math.ceil(parseFloat(getComputedStyle(el).lineHeight)))).toBe(true);
  }
});
