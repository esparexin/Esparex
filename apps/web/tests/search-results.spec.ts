import { expect, test, type Page } from '@playwright/test';
import { installForensicRoutes } from './forensicRoutes';
import { simulateKeyboardPan, sheetMeetsKeyboard } from './fixtures/authenticatedUserSession';

test.beforeEach(installForensicRoutes);

async function collapseLocationBar(page: Page) {
    await expect(page.locator('html')).toHaveAttribute('data-keyboard-open', 'false');
    const location = page.getByRole('button', { name: /Current location:/ });
    await expect(location).toBeInViewport();
    await page.evaluate(() => window.scrollTo(0, 140));
    await expect(location).not.toBeInViewport();
    return location;
}

test('mobile search covers the footer and keeps choices above a panned keyboard', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/');
    const location = await collapseLocationBar(page);
    const input = page.locator('#header-mobile-search');
    await input.click();
    await simulateKeyboardPan(page);
    const header = page.getByRole('banner');
    await expect.poll(() => header.evaluate(sheetMeetsKeyboard)).toBe(true);
    await expect(location).toBeInViewport();
    const last = header.getByRole('group', { name: 'Popular Searches' }).getByRole('button').last();
    await last.scrollIntoViewIfNeeded();
    expect(await last.evaluate(node => node.getBoundingClientRect().bottom <=
        window.visualViewport!.offsetTop + window.visualViewport!.height)).toBe(true);
    await input.fill('display');
    await header.getByRole('button', { name: 'Close search' }).click();
    await expect(input).not.toBeFocused();
    await expect(input).toHaveValue('display');
    await expect(header.getByText('Popular Searches')).toBeHidden();
    await expect(page).toHaveURL('/');
});

test('mobile home exposes every listing type and direct browsing without a footer search', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Go to Esparex Home' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Create a new listing' })).toBeEnabled();
    const location = await collapseLocationBar(page);
    await expect(page.locator('#header-mobile-search')).toBeInViewport();
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(location).toBeInViewport();
    const tabs = page.getByRole('tablist', { name: 'Listing type filter' });
    await expect(tabs.getByRole('tab')).toHaveCount(4);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 360, 375, 390, 430]) {
        await page.setViewportSize({ width, height: 568 });
        expect(await tabs.evaluate(row => row.scrollWidth - row.clientWidth)).toBe(0);
    }
    const parts = tabs.getByRole('tab', { name: 'Filter by spare parts' });
    await tabs.getByRole('tab', { name: 'Filter by all listings' }).press('End');
    await expect(parts).toBeFocused();
    await expect(parts).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('button', { name: 'Browse all listings' }).click();
    await expect(page).toHaveURL(/\/search$/);
});

test('listing images and locations stay visible when switching views and removing a budget', async ({ page, isMobile }) => {
    if (isMobile) await page.setViewportSize({ width: 320, height: 844 });
    await page.addInitScript(() => {
        localStorage.setItem('esparex_location_permission_blocked', 'true');
        localStorage.setItem('esparex_cookie_consent', 'declined');
    });
    await page.route('**/*placeholder*', route => route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="400"><rect width="200" height="400"/></svg>',
    }));
    await page.goto('/search?type=ad&q=phone&minPrice=5000&maxPrice=20000&sort=price_low_high');
    // A late optional font can leave the first visit on proportional fallback digits.
    await expect(page.locator('link[rel="preload"][as="font"]')).toHaveCount(1);
    const filters = page.getByRole('group', { name: 'Applied filters' });
    const budget = filters.getByRole('button', { name: 'Remove ₹5,000–₹20,000 filter' });
    await expect(filters.getByRole('button')).toHaveCount(2);
    const card = page.getByRole('article', { name: 'iPhone 13 128GB Midnight' });
    const checkCard = async () => {
        const image = card.getByRole('img', { name: 'iPhone 13 128GB Midnight' });
        await expect.poll(() => image.evaluate((node: HTMLImageElement) => node.naturalHeight / node.naturalWidth)).toBeCloseTo(2, 1);
        await expect(image).toHaveCSS('object-fit', 'contain');
        const spotlight = card.getByLabel('Spotlight listing');
        const save = card.getByRole('button', { name: /favorites/ });
        await expect(spotlight).toBeVisible();
        await expect(save).toBeVisible();
        const badgeBox = await spotlight.boundingBox();
        const saveBox = await save.boundingBox();
        if (!badgeBox || !saveBox) throw new Error('Missing promotion or save bounds');
        expect(saveBox.width).toBeGreaterThanOrEqual(44);
        expect(saveBox.height).toBeGreaterThanOrEqual(44);
        expect(badgeBox.x + badgeBox.width).toBeLessThanOrEqual(saveBox.x);
        const price = card.locator('[aria-label^="Price:"]');
        await expect(price).toHaveCSS('font-variant-numeric', 'tabular-nums');
        expect(await price.evaluate(node => {
            const lineHeight = parseFloat(getComputedStyle(node).lineHeight);
            return node.scrollWidth <= node.clientWidth && node.clientHeight <= Math.ceil(lineHeight);
        })).toBe(true);
        const city = card.getByText('Thiruvananthapuram');
        await expect(city).toBeVisible();
        expect(await city.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    };
    const checkCardAtBothSizes = async () => {
        await checkCard();
        if (!isMobile) return;
        await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
        await checkCard();
        await page.evaluate(() => { document.documentElement.style.removeProperty('font-size'); });
    };
    await checkCardAtBothSizes();
    await page.getByRole('button', { name: 'Switch to list view' }).click();
    await expect(page.getByRole('button', { name: 'Switch to grid view' })).toBeVisible();
    await checkCardAtBothSizes();
    await page.getByRole('button', { name: 'Load More' }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByRole('article', { name: 'iPhone 13 256GB Blue' })).toBeVisible();
    await expect(page.getByText('Location unavailable')).toHaveCount(0);
    const refreshed = page.waitForRequest(request => {
        const url = new URL(request.url());
        return url.pathname === '/api/v1/listings' && !url.searchParams.has('minPrice') && !url.searchParams.has('maxPrice');
    });
    await budget.press('Enter');
    await refreshed;
    await expect(page).toHaveURL(/\/search\?type=ad&q=phone&sort=price_low_high$/);
    await expect(filters.getByRole('button', { name: 'Remove Devices filter' })).toBeFocused();
    await expect(budget).toHaveCount(0);
    await page.goBack();
    await expect(budget).toBeVisible();
    await expect(page).toHaveURL(/page=2/);
});

test('mobile search reuses history and preserves browse filters on selection', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    const input = page.locator('#header-mobile-search');
    await input.click();
    const header = page.getByRole('banner');
    await expect(header.getByText('Popular Searches', { exact: true })).toBeVisible();
    await input.fill('screen repair');
    await input.press('Enter');
    await expect(page).toHaveURL(url => url.searchParams.get('q') === 'screen repair');
    await page.goto('/search?q=phone&type=service&page=2');
    await page.getByRole('button', { name: 'Tap to search. Current search: phone' }).click();
    await expect(input).toHaveValue('phone');
    await simulateKeyboardPan(page);
    await expect.poll(() => header.evaluate(sheetMeetsKeyboard)).toBe(true);
    await header.getByRole('button', { name: 'screen repair' }).click();
    await expect(page).toHaveURL(url => url.searchParams.get('q') === 'screen repair' &&
        url.searchParams.get('type') === 'service' && !url.searchParams.has('page'));
    await expect(input).toBeHidden();
    await page.goBack();
    await expect(page.getByRole('button', { name: 'Tap to search. Current search: phone' })).toBeVisible();
});
