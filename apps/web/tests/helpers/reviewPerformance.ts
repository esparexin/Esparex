import { createRequire } from 'node:module';
import { expect, test, type Page, type Response } from '@playwright/test';
import { installPlacementMock } from '../fixtures/authenticatedUserSession';
import { API_ROUTES, API_V1_BASE_PATH, apiPath, holdResource } from '../fixtures/userExperience';
const { LogLocationEventSchema } = createRequire(import.meta.url)('@esparex/contracts') as typeof import('@esparex/contracts');
const { HEALTH, CSRF_TOKEN, USERS_ME, CATEGORIES, HOME_FEED, LISTINGS, LOG_LOCATION_EVENT } = API_ROUTES.USER;
// Decoded home scripts on 8a8c415a3, production Webpack, both Chromium projects.
const baselineScriptBytes = 1_594_074;
const bootPaths = [HEALTH, CSRF_TOKEN, USERS_ME, CATEGORIES, HOME_FEED, LISTINGS, LOG_LOCATION_EVENT].map(apiPath);

export async function observeReviewPerformance(page: Page) {
  await page.addInitScript(() => {
    const metrics = { cls: 0, lcp: 0, lcpTag: '', imageEnd: 0, longTasks: 0 };
    Object.assign(window, { __uiReviewMetrics: metrics });
    let windowStart = 0;
    let previousShift = 0;
    let score = 0;
    new PerformanceObserver(list => list.getEntries().forEach(entry => {
      const shift = entry as PerformanceEntry & { hadRecentInput: boolean; value: number };
      if (shift.hadRecentInput) return;
      // CLS uses the worst five-second window with gaps under one second.
      if (!score || shift.startTime - previousShift >= 1000 || shift.startTime - windowStart >= 5000) {
        windowStart = shift.startTime;
        score = 0;
      }
      previousShift = shift.startTime;
      score += shift.value;
      metrics.cls = Math.max(metrics.cls, score);
    })).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver(list => list.getEntries().forEach(entry => {
      const paint = entry as LargestContentfulPaint;
      metrics.lcp = paint.startTime;
      metrics.lcpTag = paint.element?.tagName ?? '';
      metrics.imageEnd = paint.loadTime;
    })).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver(list => { metrics.longTasks += list.getEntries().length; })
      .observe({ type: 'longtask', buffered: true });
  });
}
export async function captureReviewMetrics(page: Page) {
  const review = await page.evaluate(async () => {
    const images = Array.from(document.images).filter(img => img.clientWidth && img.getBoundingClientRect().top < innerHeight);
    await Promise.allSettled(images.map(img => img.decode()));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return {
        stylesheetEnd: Math.max(0, ...performance.getEntriesByType('resource')
          .filter(entry => new URL(entry.name).pathname.endsWith('.css')).map(entry => entry.startTime + entry.duration)),
        resources: performance.getEntriesByType('resource').filter(r => r.name.includes('/_next/image')).map(entry => {
          const r = entry as PerformanceResourceTiming;
          return { url: r.name, bytes: r.encodedBodySize, duration: r.duration };
        }),
        url: location.pathname, title: document.title, width: innerWidth, scrollWidth: document.documentElement.scrollWidth,
        headings: Array.from(document.querySelectorAll('h1,h2,h3')).map(el => el.textContent?.trim()),
        text: document.body.innerText.slice(0, 1800),
        images: images.map(img => {
          const candidates = img.srcset.split(',').map(part => Number(part.trim().split(' ').pop()?.replace(/w$/, '')));
          return {
            alt: img.alt, sizes: img.sizes, width: img.clientWidth, sourceWidth: img.naturalWidth, src: img.currentSrc,
            candidate: candidates.find(w => w >= img.clientWidth * devicePixelRatio),
          };
        }),
    };
  });
  return { ...review, ...await captureDelivery(page) };
}
async function captureDelivery(page: Page) {
  return page.evaluate(paths => {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    const js = resources.filter(r => /^\/_next\/static\/.*\.js$/.test(new URL(r.name).pathname));
    const flight = resources.filter(r => new URL(r.name).searchParams.has('_rsc'));
    const links = document.querySelectorAll<HTMLAnchorElement>('[aria-labelledby="browse-categories"] a[href]');
    const categoryUrls = new Set(Array.from(links, link => link.href));
    const categoryFlights = flight.map(entry => new URL(entry.name)).filter(url => {
      url.searchParams.delete('_rsc');
      return categoryUrls.has(url.href);
    }).length;
    const summarize = (entries: PerformanceResourceTiming[]) => ({
      requests: entries.length,
      transferred: entries.reduce((sum, r) => sum + r.transferSize, 0),
      encoded: entries.reduce((sum, r) => sum + r.encodedBodySize, 0),
      decoded: entries.reduce((sum, r) => sum + r.decodedBodySize, 0),
    });
    // Resource Timing can hide cross-origin sizes. Keep only known API paths and timing.
    const waterfall = resources.flatMap(({ name, startTime, duration }) => {
      const path = new URL(name).pathname.replace(/\/$/, '');
      return paths.includes(path) ? [{ path, startTime, duration }] : [];
    });
    const downloads = js.filter(r => r.transferSize > 0);
    return {
      ttfb: nav.responseStart,
      firstContentfulPaint: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
      domReady: nav.domContentLoadedEventEnd,
      load: nav.loadEventEnd,
      performance: (window as Window & { __uiReviewMetrics?: unknown }).__uiReviewMetrics,
      js: summarize(js),
      repeatedScriptTransfers: downloads.length - new Set(downloads.map(r => r.name)).size,
      flight: summarize(flight), categoryFlights, waterfall,
    };
  }, bootPaths);
}
export async function checkPublicBoot(page: Page, mode: 'live' | 'hold-health') {
  await observeReviewPerformance(page);
  const locationEvents: string[] = [];
  const counts = new Map<string, number>();
  const isApi = (url: string) => new URL(url).pathname.startsWith(API_V1_BASE_PATH + '/');
  page.on('request', request => {
    if (!isApi(request.url()) || request.method() === 'OPTIONS') return;
    const path = new URL(request.url()).pathname.replace(/\/$/, '');
    if (path === apiPath(LOG_LOCATION_EVENT) && request.method() === 'POST') {
      const event = LogLocationEventSchema.safeParse(request.postDataJSON());
      if (event.success && event.data.eventType) return void locationEvents.push(event.data.eventType);
    }
    counts.set(path, (counts.get(path) ?? 0) + 1);
  });
  let rateLimited = false;
  page.on('response', response => {
    if (response.status() === 429 && isApi(response.url())) rateLimited = true;
  });
  if (mode === 'hold-health') {
    await installPlacementMock(page);
    const health = '**' + apiPath(HEALTH);
    const release = await holdResource(page, health);
    let response: Promise<Response>;
    try {
      const csrf = page.waitForRequest('**' + apiPath(CSRF_TOKEN));
      await Promise.all([page.waitForRequest(health), csrf, page.goto('/', { waitUntil: 'domcontentloaded' })]);
      await expect(page.locator('#home-feed-heading')).toBeVisible();
      response = page.waitForResponse(health);
    } finally {
      release();
    }
    expect((await response).ok()).toBe(true);
  } else await page.goto('/');
  await page.waitForLoadState('networkidle');
  const metrics = await captureDelivery(page);
  await test.info().attach('public-boot', { body: JSON.stringify({ ...metrics, locationEvents }), contentType: 'application/json' });
  expect(metrics.js.requests).toBeGreaterThan(0);
  expect(metrics.categoryFlights, 'Category requests require navigation intent').toBe(0);
  expect(metrics.js.decoded).toBeGreaterThan(0);
  expect(metrics.js.decoded, 'Home JS must stay below the eager dialog baseline').toBeLessThan(baselineScriptBytes);
  expect(metrics.repeatedScriptTransfers).toBe(0);
  expect(locationEvents, 'One delivery per validated location event at boot').toEqual([...new Set(locationEvents)]);
  expect(rateLimited).toBe(false);
  const single = [HEALTH, CSRF_TOKEN, USERS_ME].map(apiPath);
  for (const [path, count] of counts) {
    const label = bootPaths.includes(path) ? path : 'other API endpoint';
    expect(count, label).toBeLessThanOrEqual(single.includes(path) ? 1 : 2);
  }
}
