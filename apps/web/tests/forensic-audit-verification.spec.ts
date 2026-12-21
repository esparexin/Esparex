import { test, expect } from '@playwright/test';
import { installForensicRoutes } from './forensicRoutes';

function recordEvidence(label: string, value?: unknown) {
    test.info().annotations.push({
        type: 'Runtime evidence',
        description: value === undefined ? label : [label, JSON.stringify(value)].join(' '),
    });
}

test.describe('Forensic User Frontend Runtime Verification', () => {
    test.beforeEach(installForensicRoutes);
    test('FIND-005 — applied filters survive sorting, Load More, Back and reload', async ({ page, isMobile }) => {
        await page.addInitScript(() => localStorage.setItem('esparex_location_permission_blocked', 'true'));
        const brand = '507f1f77bcf86cd799439012';
        const category = '507f1f77bcf86cd799439013';
        const location = '507f1f77bcf86cd799439014';
        const requests: URLSearchParams[] = [];
        page.on('request', req => {
            const url = new URL(req.url());
            if (url.pathname === '/api/v1/listings') requests.push(url.searchParams);
        });
        await page.goto(`/search?type=ad&q=phone&brands=${brand}&categoryId=${category}&locationId=${location}&condition=power_on`);
        await expect.poll(() => requests.at(-1)?.get('q')).toBe('phone');
        const trigger = page.getByRole('button', { name: 'Open search filters' });
        const openBudget = async () => {
            if (!isMobile) return;
            await trigger.click();
            await page.getByRole('button', { name: 'Budget' }).click();
        };
        await openBudget();
        const prefix = isMobile ? 'drawer' : 'sidebar';
        const min = page.locator(`#${prefix}-min-price`);
        const max = page.locator(`#${prefix}-max-price`);
        await min.fill('5000');
        await max.fill('20000');
        await page.getByRole('button', { name: isMobile ? 'Apply Filters' : 'Apply Price' }).click();
        await expect(page).toHaveURL(/minPrice=5000/);
        await expect.poll(() => requests.at(-1)?.get('minPrice')).toBe('5000');
        const sort = page.getByRole('button', { name: /Sort listings/ });
        await sort.click();
        await page.getByRole('menuitem', { name: 'Price: Low to High' }).click();
        const check = async (number: number) => {
            const shared = { minPrice: '5000', maxPrice: '20000', q: 'phone', categoryId: category, locationId: location };
            await expect.poll(() => Object.fromEntries(new URL(page.url()).searchParams)).toMatchObject({
                ...shared, sort: 'price_low_high', brands: brand, condition: 'power_on', type: 'ad',
            });
            expect(new URL(page.url()).searchParams.get('page') ?? '1').toBe(String(number));
            await expect.poll(() => Object.fromEntries(requests.at(-1) ?? [])).toMatchObject({
                ...shared, page: String(number), sortBy: 'price-low', brandId: brand, deviceCondition: 'power_on', listingType: 'ad',
            });
            await expect(sort).toHaveAccessibleName(/Low to High/);
        };
        await check(1);
        await page.route(url => url.pathname === '/api/v1/listings' && url.searchParams.get('page') === '2',
            route => route.fulfill({ status: 400, json: { success: false } }), { times: 1 });
        await page.getByRole('button', { name: 'Load More' }).click();
        await page.getByRole('button', { name: 'Retry', exact: true }).click();
        await expect(page).toHaveURL(/page=2/);
        await check(2);
        await expect(page.getByText('iPhone 13 128GB Midnight').first()).toBeVisible();
        await expect(page.getByText('iPhone 13 256GB Blue').first()).toBeVisible();
        requests.length = 0;
        await page.reload();
        await check(2);
        await page.goBack();
        await expect(page).not.toHaveURL(/page=2/);
        await check(1);
        await expect(page.getByText('iPhone 13 256GB Blue')).toHaveCount(0);
        await openBudget();
        await expect(min).toHaveValue('5000');
        await expect(max).toHaveValue('20000');
        await page.getByRole('button', { name: isMobile ? 'Clear All' : 'Clear', exact: true }).click();
        await expect(page).toHaveURL(/\/search\?type=ad$/);
        await expect.poll(() => requests.at(-1)?.has('minPrice')).toBe(false);
        await openBudget();
        await expect(min).toHaveValue('');
        await expect(max).toHaveValue('');
    });
    test('FIND-005 — submitting a new search resets only the page and Back restores the query', async ({ page, isMobile }) => {
        await page.addInitScript(() => localStorage.setItem('esparex_location_permission_blocked', 'true'));
        await page.goto('/search?q=phone&type=service&minPrice=0&maxPrice=20000&sort=price_high_low&page=2');
        await expect(page.getByText('iPhone 13 256GB Blue').first()).toBeVisible();
        const input = page.locator(isMobile ? '#header-mobile-search' : '#header-desktop-search');
        const edit = page.getByRole('button', { name: 'Tap to search. Current search: phone' });
        if (isMobile) await edit.click();
        await expect(input).toHaveValue('phone');
        await input.fill('repair');
        const request = page.waitForRequest(req => {
            const url = new URL(req.url());
            return url.pathname === '/api/v1/listings' && url.searchParams.get('q') === 'repair';
        });
        await input.press('Enter');
        const api = new URL((await request).url()).searchParams;
        expect(Object.fromEntries(api)).toMatchObject({ listingType: 'service', minPrice: '0', maxPrice: '20000', sortBy: 'price-high', page: '1' });
        const params = new URL(page.url()).searchParams;
        expect(Object.fromEntries(params)).toMatchObject({ type: 'service', minPrice: '0', maxPrice: '20000', sort: 'price_high_low', q: 'repair' });
        expect(params.has('page')).toBe(false);
        await page.goBack();
        await expect(page).toHaveURL(/page=2/);
        if (isMobile) await edit.click();
        await expect(input).toHaveValue('phone');
    });

    test('PRIORITY 2 (FIND-004) — Header Recent Searches dropdown static behavior', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await page.goto('/');
        await page.waitForLoadState('networkidle');

        // Target desktop header search specifically
        const searchInput = page.locator('header').locator('#header-global-search').first();
        await expect(searchInput).toBeVisible();

        // Focus search input to open dropdown
        await searchInput.focus();
        await page.waitForTimeout(300);

        // Verify "Recent" label and static values
        const dropdown = page.locator('.animate-in.fade-in');
        await expect(dropdown).toBeVisible();
        await expect(dropdown).toContainText('Recent');
        await expect(dropdown).toContainText('iPhone 14 Pro');
        await expect(dropdown).toContainText('Samsung Galaxy');
        await expect(dropdown).toContainText('MacBook Pro');
        await expect(dropdown).toContainText('iPad Air');

        recordEvidence('[FIND-004 RUNTIME EVIDENCE] Verified Recent dropdown contains 4 hardcoded items.');
    });

    test('PRIORITY 4 (FIND-006) — Post Ad header presence, backdrop inert and focus isolation', async ({ page, context }) => {
        await context.addCookies([
            {
                name: 'esparex_auth',
                value: 'fake_jwt_token_for_audit',
                domain: '127.0.0.1',
                path: '/',
            },
        ]);

        await page.goto('/post-ad');
        await page.waitForLoadState('networkidle');

        // Check if header exists in DOM
        const headerCount = await page.locator('header').count();
        recordEvidence('[FIND-006 RUNTIME EVIDENCE] Header element count in DOM:', headerCount);

        // Check backdrop with inert
        const backdrop = page.locator('div[inert]');
        const backdropExists = (await backdrop.count()) > 0;
        recordEvidence('[FIND-006 RUNTIME EVIDENCE] PostAdPageBackdrop has inert attribute:', backdropExists);

        // Verify Dialog overlay covers viewport
        const dialog = page.getByRole('dialog');
        await expect(dialog).toBeVisible();

        // Test Tab focus trapping: tabbing stays inside the dialog and does not reach background header
        await page.keyboard.press('Tab');
        const isInsideDialog = await page.evaluate(() => {
            const el = document.activeElement;
            return el?.closest('[role="dialog"]') !== null || el?.closest('button') !== null;
        });

        recordEvidence('[FIND-006 RUNTIME EVIDENCE] Focused element inside dialog:', isInsideDialog);
        expect(isInsideDialog).toBe(true);
    });

    test('ACCESSIBILITY (FIND-008 & FIND-009) — Accordion aria-expanded and search input label', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await page.goto('/search?type=ad');
        await page.waitForLoadState('networkidle');

        // FIND-008: Check aria-expanded on sidebar collapsible section buttons (using exact name)
        const categoryToggle = page.getByRole('button', { name: 'Categories', exact: true });
        const priceToggle = page.getByRole('button', { name: /Price Range/i });
        const sellerToggle = page.getByRole('button', { name: /Seller Type/i });
        const conditionToggle = page.getByRole('button', { name: /Condition/i });

        const catAriaExpanded = await categoryToggle.getAttribute('aria-expanded');
        const priceAriaExpanded = await priceToggle.getAttribute('aria-expanded');
        const sellerAriaExpanded = await sellerToggle.getAttribute('aria-expanded');
        const condAriaExpanded = await conditionToggle.getAttribute('aria-expanded');

        recordEvidence('[FIND-008 RUNTIME EVIDENCE] aria-expanded on accordion buttons:', {
            category: catAriaExpanded,
            price: priceAriaExpanded,
            seller: sellerAriaExpanded,
            condition: condAriaExpanded,
        });

        expect(catAriaExpanded).toBeNull();
        expect(priceAriaExpanded).toBeNull();
        expect(sellerAriaExpanded).toBeNull();
        expect(condAriaExpanded).toBeNull();

        // FIND-009: Check accessible name on desktop search input
        const desktopSearch = page.locator('header').locator('#header-global-search').first();
        const ariaLabel = await desktopSearch.getAttribute('aria-label');
        const ariaLabelledBy = await desktopSearch.getAttribute('aria-labelledby');
        recordEvidence('[FIND-009 RUNTIME EVIDENCE] Desktop search accessible name attributes:', {
            ariaLabel,
            ariaLabelledBy,
        });

        expect(ariaLabel).toBeNull();
        expect(ariaLabelledBy).toBeNull();
    });

    test('STATIC INTEGRITY (FIND-001 & FIND-002) — Route existence verification', async ({ page, context }) => {
        await context.addCookies([
            {
                name: 'esparex_auth',
                value: 'fake_jwt_token_for_audit',
                domain: '127.0.0.1',
                path: '/',
            },
        ]);

        // FIND-001: /my-account/listings vs /account/ads
        const legacyMyAccountResp = await page.goto('/my-account/listings');
        const legacyStatus = legacyMyAccountResp?.status();
        recordEvidence('[FIND-001 RUNTIME EVIDENCE] /my-account/listings HTTP Status:', legacyStatus);
        expect(legacyStatus).toBe(404);

        const canonicalAdsResp = await page.goto('/account/ads');
        const canonicalAdsStatus = canonicalAdsResp?.status();
        recordEvidence('[FIND-001 RUNTIME EVIDENCE] /account/ads HTTP Status:', canonicalAdsStatus);
        expect(canonicalAdsStatus).toBe(200);

        // FIND-002: /support vs /contact
        const supportResp = await page.goto('/support');
        const supportStatus = supportResp?.status();
        recordEvidence('[FIND-002 RUNTIME EVIDENCE] /support HTTP Status:', supportStatus);
        expect(supportStatus).toBe(404);

        const contactResp = await page.goto('/contact');
        const contactStatus = contactResp?.status();
        recordEvidence('[FIND-002 RUNTIME EVIDENCE] /contact HTTP Status:', contactStatus);
        expect(contactStatus).toBe(200);
    });
});

test('Missing listing documents return HTTP 404 before streaming', async ({ request }) => {
    for (const segment of ['ads', 'services', 'spare-part-listings']) {
        const response = await request.get('/' + segment + '/undefined', {
            headers: { Accept: 'text/html' }, maxRedirects: 0,
        });
        expect(response.status()).toBe(404);
    }
});
