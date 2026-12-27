import { createRequire } from 'node:module';
import type { IConversationDTO } from '@esparex/contracts';
import { expect, type Page } from '@playwright/test';
import { mockListing } from '../editListingFixtures';
import { smokeCategory, CATEGORY_ID, BRAND_ID, MODEL_ID, installPostAdCatalogMocks } from '../postAdCatalogFixtures';
import { smokePostingBalance, smokeUser, smokeLocation, envelope, fulfillJson, installEmptyHomeFeed, installAuthenticatedUserApiMocks } from './authenticatedUserSession';
const { SMART_ALERT_MATCH_PAGE, SmartAlertQuotaEnvelopeSchema, SmartAlertMatchesEnvelopeSchema } = createRequire(import.meta.url)('@esparex/contracts') as typeof import('@esparex/contracts');
export const { API_ROUTES } = createRequire(import.meta.url)('@esparex/shared') as typeof import('@esparex/shared');
export const reviewApi = new URL(`http://127.0.0.1:${process.env.UI_FIXTURE_PORT || 3101}`);
const photos = process.env.UI_REVIEW_PHOTOS?.split(',').filter(Boolean);
export const reviewUser = { ...smokeUser, name: 'UI Review Seller', businessStatus: 'live', businessId: '64b0000000000000000000cc' };
export const reviewListings = ['ad', 'service', 'spare_part'].map((listingType, index) => ({
  ...mockListing, id: `64b${(index + 16).toString(16).padStart(21, '0')}`, _id: `64b${(index + 16).toString(16).padStart(21, '0')}`,
  sellerId: smokeUser.id, listingType, categoryId: CATEGORY_ID, brandId: BRAND_ID, modelId: MODEL_ID,
  title: ['iPhone 14 · 128 GB · Excellent condition', 'Display and battery repair with warranty', 'Original replacement display assembly'][index],
  seoSlug: ['review-device', 'review-service', 'review-part'][index],
  formattedPrice: ['₹24,500', '₹1,200', '₹3,800'][index], price: [24500, 1200, 3800][index], currency: 'INR',
  sellerName: reviewUser.name, location: smokeUser.location, sellerType: 'business',
  images: photos?.length ? [photos[index % photos.length]!, photos[(index + 1) % photos.length]!] : ['/ui-review/device.svg', '/ui-review/device-detail.svg'],
  createdAt: '2026-12-15T10:00:00.000Z', updatedAt: '2026-12-15T10:00:00.000Z',
  isPhoneVerified: true, isChatLocked: false, businessId: reviewUser.businessId,
}));
export const reviewBusiness = {
  id: reviewUser.businessId, _id: reviewUser.businessId, name: 'UI Review Repairs', slug: 'ui-review-repairs',
  ownerId: smokeUser.id, userId: smokeUser.id, status: 'live', businessStatus: 'live',
  description: 'Synthetic fixture: device repairs, tested spare parts and local collection.',
  mobile: smokeUser.mobile, email: 'fixture@example.test', businessTypes: ['service', 'spare_parts'],
  location: { ...smokeUser.location, address: 'Fixture Market Road', pincode: '500001' },
  images: reviewListings[0]!.images.slice(0, 1), categories: [smokeCategory], isVerified: true,
};
export const reviewConversation: IConversationDTO = {
  id: '64b0000000000000000000dd',
  ad: { id: reviewListings[0]!.id, title: reviewListings[0]!.title!, thumbnail: reviewListings[0]!.images[0]!, listingType: 'ad' },
  buyer: { id: smokeUser.id, name: reviewUser.name },
  seller: { id: '64b0000000000000000000ee', name: 'Fixture Seller' },
  lastMessage: 'Is collection available this evening?', lastMessageAt: '2026-12-18T08:00:00.000Z',
  unreadBuyer: 2, unreadSeller: 0, isBlocked: false, isAdClosed: false,
  createdAt: '2026-12-15T08:00:00.000Z', updatedAt: '2026-12-18T08:00:00.000Z',
};
export function reviewResponse(rawPath: string): unknown | undefined {
  const url = new URL(rawPath, 'http://fixture.test');
  const path = url.pathname.replace(/^\/api\/v1\//, '');
  const type = url.searchParams.get('listingType');
  const listings = type ? reviewListings.filter(item => item.listingType === type) : reviewListings;
  const page = { items: listings, pagination: { page: 1, limit: 20, total: listings.length, hasMore: false } };
  if (path === 'health') return { success: true, status: 'ok', mode: 'synthetic-ui-review' };
  if (path === 'csrf-token' || path === 'auth/csrf') return { csrfToken: 'synthetic-ui-review' };
  if (path === 'auth/me') return { success: true, user: reviewUser };
  if (path === API_ROUTES.USER.USERS_POSTING_BALANCE) return envelope(smokePostingBalance);
  if (path === 'users/me') return envelope(reviewUser);
  if (path === 'listings/home') return envelope({ ads: listings, hasMore: false, nextCursor: null });
  if (path === 'listings' || path === 'listings/mine' || path === 'listings/my') return envelope(page);
  if (/listings\/my\/status-counts/.test(path)) return envelope({ live: 3, pending: 0, expired: 0 });
  if (/^listings\/[^/]+$/.test(path)) return envelope(reviewListings.find(item => item.id === path.split('/').pop()) ?? reviewListings[0]);
  if (path === API_ROUTES.USER.USERS_SAVED_ADS) return envelope(reviewListings);
  if (/^users\/[^/]+\/profile$/.test(path)) return envelope({ user: reviewUser, ads: reviewListings });
  if (path === 'catalog/categories') return envelope([smokeCategory]);
  if (path === `catalog/categories/${CATEGORY_ID}`) return envelope(smokeCategory);
  if (path.startsWith('catalog/brands')) return envelope(path.split('/').length > 2 ? { id: BRAND_ID, name: 'Apple', slug: 'apple' } : [{ id: BRAND_ID, name: 'Apple', slug: 'apple' }]);
  if (path.startsWith('catalog/models')) return envelope(path.split('/').length > 2 ? { id: MODEL_ID, name: 'iPhone 14', slug: 'iphone-14', brandId: BRAND_ID, categoryId: CATEGORY_ID } : []);
  if (path === 'businesses' || /^businesses\/public\/?$/.test(path)) return envelope([reviewBusiness]);
  if (path === 'businesses/me' || /^businesses\/(?:public\/)?[^/]+$/.test(path)) return envelope(reviewBusiness);
  if (/businesses\/.+\/(ads|services|spare-parts|listings)/.test(path)) return envelope(type === "ad" && path === API_ROUTES.USER.BUSINESS_LISTINGS(reviewBusiness.id) ? rowTransitionResponse(url.href).data.ads : listings);
  if (path === 'chat/list') return envelope([reviewConversation]);
  if (/^chat\/[^/]+\/messages$/.test(path)) return envelope([]);
  if (path === `chat/${reviewConversation.id}`) return envelope(reviewConversation);
  if (path === API_ROUTES.USER.SMART_ALERTS_QUOTA) return SmartAlertQuotaEnvelopeSchema.parse(envelope({ limit: 5, used: 0, remaining: 5, resetsAt: '2027-01-01T00:00:00.000Z' }));
  if (path === API_ROUTES.USER.SMART_ALERTS_MATCHES) return SmartAlertMatchesEnvelopeSchema.parse(envelope({ matches: [], total: 0, page: SMART_ALERT_MATCH_PAGE.page, limit: SMART_ALERT_MATCH_PAGE.limit, totalPages: 1 }));
  if (path.includes('smart-alerts') || path.includes('saved-searches')) return envelope([]);
  if (path === API_ROUTES.USER.LOCATIONS) return envelope(smokeLocation.display.toLowerCase().includes(url.searchParams.get('q')?.toLowerCase() ?? '') ? [smokeLocation] : []);
  return undefined;
}
export async function holdResource(page: Page, pattern: string) {
    let release!: () => void;
    const held = new Promise<void>(resolve => { release = resolve; });
    await page.route(pattern, async route => { await held; await route.fallback(); });
    return release;
}
export async function checkPendingSwipe(page: Page) {
  const touch = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
  const footer = page.getByRole('contentinfo');
  const cards = page.locator('main article');
  const empty = page.getByText('No spare parts available right now.');
  const scroll = (top: number) => page.evaluate(y => window.scrollTo({ top: y, behavior: 'instant' }), top);
  const offset = await page.evaluate(() => Math.floor(innerHeight * 0.75));
  for (const [type, count] of [['ad', 12], ['service', 1], ['spare_part', 0]] as const) {
    const release = await holdResource(page, '**/api/v1/listings/home?**listingType=' + type + '**');
    const tab = page.locator('#tab-listing-type-' + type);
    let pendingHeight: number;
    try {
      if (touch) await tab.tap();
      else await tab.click();
      await expect(page.getByText('Loading listings', { exact: true })).toBeAttached();
      await expect(cards).toHaveCount(0);
      if (touch) await scroll(offset);
      await expect(footer).toHaveCSS('opacity', '1');
      await expect(footer).toHaveCSS('pointer-events', 'auto');
      await expect(footer).not.toBeInViewport();
      pendingHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    } finally {
      release();
    }
    await expect(cards).toHaveCount(count);
    await expect(page.getByText('Loading listings', { exact: true })).not.toBeAttached();
    if (touch) expect(await page.evaluate(() => scrollY)).toBe(offset);
    if (type === 'ad') {
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      expect(Math.abs(height - pendingHeight)).toBeLessThanOrEqual(1);
      const heights = await cards.evaluateAll(items => items.map(item => item.clientHeight));
      expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1);
      await expect(cards.first().getByRole('button', { name: 'Remove from favorites' })).toBeVisible();
      const save = cards.nth(1).getByRole('button', { name: 'Add to favorites' });
      const box = await save.boundingBox();
      expect(Math.min(box?.height ?? 0, box?.width ?? 0)).toBeGreaterThanOrEqual(44);
    }
    if (type !== 'ad') await expect(count ? cards.first() : empty).toBeInViewport();
    await expect(footer).not.toBeInViewport();
    await scroll(96);
  }
  await expect(empty).toBeInViewport();
  await scroll(0);
  await expect(page.locator('[data-scroll-reserve]')).toHaveCount(0);
}

export async function installPublicPageMocks(page: Page) {
  await page.route(/\/api\/v1\/health\/?$/, route => fulfillJson(route, { success: true, status: "ok", mode: "ui-governance" }));
  await page.route(/\/api\/v1\/catalog\/categories(\?.*)?$/, route => fulfillJson(route, envelope([smokeCategory])));
  await installEmptyHomeFeed(page);
  await page.route(/\/api\/v1\/listings(\?.*)?$/, route => fulfillJson(route, envelope({ items: [], total: 0 })));
}

// Synthetic Home filters for the multi-row, single-row and empty transitions.
export function rowTransitionResponse(url: string) {
  const type = new URL(url).searchParams.get('listingType');
  const ads = type === 'ad' ? Array.from({ length: 12 }, (_, index) => {
    const id = (index + 1).toString(16).padStart(24, '0');
    // A single-line first row must reserve the same space as the two-line rows.
    const listing = reviewListings[0]!;
    return { ...listing, id, _id: id, title: index < 2 ? 'iPhone 14' : listing.title };
  }) : reviewListings.filter(item => item.listingType === 'service' && type === 'service');
  return envelope({ ads, hasMore: false, nextCursor: null });
}

export async function installUserExperienceFixtures(page: Page) {
  await installAuthenticatedUserApiMocks(page);
  await installPostAdCatalogMocks(page);
  const { installPlansWalletMocks } = await import('./plansWallet');
  await installPlansWalletMocks(page);
  await page.route(/\/(?:_next\/image\?|ui-review\/.*\.svg)/, async route => {
    const url = new URL(route.request().url());
    const asset = url.searchParams.get('url') ?? url.pathname;
    if (!asset.startsWith('/ui-review/')) return route.fallback();
    await route.fulfill({ response: await page.request.get(new URL(asset, reviewApi).href) });
  });
  await page.route('**/api/v1/**', async route => {
    const body = reviewResponse(route.request().url());
    if (body === undefined) return route.fallback();
    await route.fulfill({ json: body });
  });
}

export async function observeReviewPerformance(page: Page) {
  await page.addInitScript(() => {
    const metrics = { cls: 0, lcp: 0, lcpTag: '', imageEnd: 0, longTasks: 0 };
    Object.assign(window, { __uiReviewMetrics: metrics });
    new PerformanceObserver(list => list.getEntries().forEach(entry => {
      const shift = entry as PerformanceEntry & { hadRecentInput: boolean; value: number };
      if (!shift.hadRecentInput) metrics.cls += shift.value;
    })).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver(list => list.getEntries().forEach(entry => {
      const paint = entry as LargestContentfulPaint;
      metrics.lcp = paint.startTime;
      metrics.lcpTag = paint.element?.tagName ?? '';
      metrics.imageEnd = paint.loadTime;
    }))
      .observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver(list => { metrics.longTasks += list.getEntries().length; })
      .observe({ type: 'longtask', buffered: true });
  });
}

export async function captureReviewMetrics(page: Page) {
  return page.evaluate(async () => {
    const images = Array.from(document.images).filter(img => img.clientWidth && img.getBoundingClientRect().top < innerHeight);
    await Promise.allSettled(images.map(img => img.decode()));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    return {
        ttfb: navigation.responseStart,
        firstContentfulPaint: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
        stylesheetEnd: Math.max(0, ...performance.getEntriesByType('resource')
          .filter(entry => new URL(entry.name).pathname.endsWith('.css')).map(entry => entry.startTime + entry.duration)),
        resources: performance.getEntriesByType('resource').filter(r => r.name.includes('/_next/image')).map(entry => {
          const r = entry as PerformanceResourceTiming;
          return { url: r.name, bytes: r.encodedBodySize, duration: r.duration };
        }),
        url: location.pathname, title: document.title, width: innerWidth, scrollWidth: document.documentElement.scrollWidth,
        headings: Array.from(document.querySelectorAll('h1,h2,h3')).map(el => el.textContent?.trim()),
        text: document.body.innerText.slice(0, 1800),
        performance: (window as Window & { __uiReviewMetrics?: unknown }).__uiReviewMetrics,
        images: images.map(img => {
          const candidates = img.srcset.split(',').map(part => Number(part.trim().split(' ').pop()?.replace(/w$/, '')));
          return {
            alt: img.alt, sizes: img.sizes, width: img.clientWidth, sourceWidth: img.naturalWidth, src: img.currentSrc,
            candidate: candidates.find(w => w >= img.clientWidth * devicePixelRatio),
          };
        }),
    };
  });
}
export async function checkListingNavigation(page: Page) {
  await installUserExperienceFixtures(page);
  for (const [index, base] of ['ads', 'services', 'spare-part-listings'].entries()) {
    const listing = reviewListings[index]!;
    await page.goto(`/${base}/${listing.seoSlug}-${listing.id}`);
    await expect(page.locator('[aria-label="Open account menu"]')).toBeAttached();
    const trail = page.getByRole('navigation', { name: 'Breadcrumb' });
    await expect(trail.locator('[aria-current="page"]')).toHaveText(listing.title);
    for (const width of [320, 390, 768]) {
      await page.setViewportSize({ width, height: 844 });
      const header = await page.locator('header').first().boundingBox();
      if (width < 768) await expect(page.getByRole('button', { name: 'Go back', exact: true })).toBeVisible();
      await expect(page.getByRole('contentinfo')).not.toBeInViewport();
      const links = await trail.getByRole('link').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()));
      expect(links).toHaveLength(3);
      for (const [i, rect] of links.entries()) {
        expect(rect.y).toBeGreaterThanOrEqual(header!.y + header!.height);
        expect(rect.height).toBeGreaterThanOrEqual(44);
        expect(rect.y).toBe(links[0].y);
        expect(rect.left).toBeGreaterThanOrEqual(links[i - 1]?.right ?? 0);
        expect(rect.right).toBeLessThanOrEqual(width);
      }
    }
  }
  await page.setViewportSize({ width: 320, height: 844 });
  const saved = new Map(reviewListings.map(item => [item.id, item]));
  const endpoint = `**/api/v1/${API_ROUTES.USER.USERS_SAVED_ADS}`;
  await page.route(endpoint, route => fulfillJson(route, envelope([...saved.values()])));
  await page.route(`${endpoint}/*`, route => route.request().method() === 'DELETE' && saved.delete(new URL(route.request().url()).pathname.split('/').pop()!)
    ? route.fulfill({ status: 204 }) : route.fallback());
  await page.goto('/account/saved');
  const hearts = page.getByRole('button', { name: 'Remove from favorites' });
  await expect(hearts).toHaveCount(reviewListings.length);
  for (let remaining = reviewListings.length - 1; remaining >= 0; remaining--) {
    await hearts.first().press('Enter');
    await expect(hearts).toHaveCount(remaining);
    if (remaining) await expect(hearts.first()).toBeFocused();
  }
  await expect(page.getByRole('button', { name: 'Explore Marketplace' })).toBeFocused();
}
