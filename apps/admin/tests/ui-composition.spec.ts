import { catalogManagementTabs } from '../src/components/layout/adminModuleTabSets';
import { createRequire } from 'node:module';
import { buildAdminPayload } from './catalogRequestFixtures';
import { test, expect } from '@playwright/test';

const ADMIN_BASE_URL = process.env.ADMIN_FRONTEND_BASE_URL || 'http://127.0.0.1:3001';

const { SmartAlertLogsEnvelopeSchema, AdminSmartAlertsEnvelopeSchema }: typeof import('@esparex/contracts') = createRequire(import.meta.url)('@esparex/contracts');
const { ADMIN_ROUTES, NOTIFICATIONS_MANAGE }: typeof import('@esparex/shared') = createRequire(import.meta.url)('@esparex/shared');

test.describe('UI Composition Standards', () => {
  test.beforeEach(async ({ page }) => {
    const hostname = new URL(ADMIN_BASE_URL).hostname;
    await page.context().addCookies([
      {
        name: "admin_token",
        value: "e2e-admin-token",
        domain: hostname,
        path: "/",
        httpOnly: true,
        sameSite: "Lax"
      }
    ]);

    await page.route('**/api/v1/admin/**', async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith('/me')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(buildAdminPayload()),
        });
        return;
      }
      if (path.includes('/categories') || path.includes('/brands') || path.includes('/models') || path.includes('/catalog-requests')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: [] }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: {} }),
      });
    });
  });

  test('delivery logs preserve criteria and support keyboard pagination', async ({ page }) => {
    await page.route(`**${ADMIN_ROUTES.SMART_ALERT_LOGS}**`, async route => {
      const { pathname, searchParams } = new URL(route.request().url());
      const current = Number(searchParams.get('page'));
      const limit = Number(searchParams.get('limit'));
      const timestamp = new Date().toISOString();
      const item = {
        id: String(current), deliveredAt: timestamp,
        alertId: { id: 'alert', name: 'Phone alert', criteria: { minPrice: 0, refurbished: false } },
        adId: { id: 'ad', title: `Phone listing ${current}`, price: 0, location: 'Hyderabad', status: 'active' },
      };
      await route.fulfill({ json: SmartAlertLogsEnvelopeSchema.parse({
        success: true, error: null, meta: { path: pathname, timestamp },
        data: { items: [item], pagination: { page: current, limit, total: limit + 1, totalPages: 2 } },
      }) });
    });
    await page.route(`**${ADMIN_ROUTES.SMART_ALERTS}?**`, async route => {
      const { pathname, searchParams } = new URL(route.request().url());
      const limit = Number(searchParams.get('limit'));
      await route.fulfill({ json: AdminSmartAlertsEnvelopeSchema.parse({
        success: true, error: null, meta: { path: pathname, timestamp: new Date().toISOString() },
        data: {
          items: [{ id: 'alert', name: 'Phone alert', userId: 'user', isActive: true }],
          pagination: { page: 1, limit, total: 1, totalPages: 1 },
        },
      }) });
    });
    await page.goto('/smart-alerts');
    const row = page.getByRole('row').filter({ hasText: 'Phone listing 1' });
    await expect(row).toContainText('Hyderabad');
    await expect(row).toContainText('false');
    await expect(row).toContainText(/min Price:\s*0/i);
    const next = page.getByRole('button', { name: 'Next', exact: true });
    await next.focus();
    await expect(next).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByText('Phone listing 2')).toBeVisible();
    await expect(next).toBeDisabled();
    await page.getByRole('button', { name: 'Alert Management' }).press('Enter');
    const select = page.getByRole('checkbox', { name: 'Select alert Phone alert' });
    await select.press('Space');
    await expect(select).toBeChecked();
    await expect(page.getByRole('checkbox', { name: 'Select all alerts on this page' })).toBeChecked();
    await expect(page.getByRole('button', { name: 'Delete alert Phone alert' })).toBeVisible();
    await expect(next).toHaveCount(0);
  });

  test('notification entry points follow the explicit broadcast grant', async ({ page }) => {
    const payload = buildAdminPayload();
    payload.data.admin.role = 'moderator';
    await page.route('**/api/v1/admin/**', async route => {
        if (new URL(route.request().url()).pathname.endsWith('/me')) {
            await route.fulfill({ json: payload });
        } else await route.fallback();
    });
    await page.goto('/notifications');
    await expect(page).toHaveURL(/\/dashboard$/);
    const shortcut = page.getByRole('link', { name: 'Manage notifications' });
    await expect(page.getByRole('button', { name: 'Logout' })).toBeVisible();
    await expect(shortcut).toHaveCount(0);
    payload.data.admin.permissions = [NOTIFICATIONS_MANAGE];
    await page.reload();
    await shortcut.click();
    await expect(page.getByRole('heading', { name: 'Broadcast Console' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Smart Alerts' })).toHaveCount(0);
    await page.goto('/smart-alerts');
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test.describe('Device Catalog', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/categories?tab=categories');
    });

    test('sidebar follows breakpoints and returns keyboard focus after dismissal', async ({ page }) => {
      const trigger = page.getByRole('button', { name: 'Open navigation menu' });
      const panel = page.locator('aside nav');
      await page.setViewportSize({ width: 1440, height: 900 });
      await expect(panel.first()).toBeVisible();
      await page.setViewportSize({ width: 390, height: 844 });
      await expect(trigger).toBeVisible();
      await expect(panel).toBeHidden();
      await trigger.press('Enter');
      const menu = page.getByRole('dialog', { name: 'Admin navigation' });
      await expect(menu).toBeVisible();
      await page.keyboard.press('Shift+Tab');
      await expect.poll(() => menu.evaluate(node => node.contains(document.activeElement))).toBe(true);
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
      await page.setViewportSize({ width: 1440, height: 900 });
      await expect(page.locator('aside nav a').first()).toBeVisible();
      await page.locator('aside nav a').first().focus();
      await expect(page.locator('aside nav a').first()).toBeFocused();
    });

    test('catalog tabs share one mobile search and restore focus', async ({ page }) => {
      const search = page.getByRole('button', { name: 'Open global search' });
      for (const width of [320, 375, 390]) {
        await page.setViewportSize({ width, height: 812 });
        await expect(page.getByRole('button', { name: 'Open navigation menu' })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Manage notifications' })).toHaveAttribute('href', '/notifications');
        await expect.poll(() => page.locator('header').first().evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      }
      for (const tab of catalogManagementTabs) {
        await page.getByRole('tablist').getByText(tab.label, { exact: true }).click();
        await expect(page).toHaveURL(new URL(tab.href, ADMIN_BASE_URL).href);
        await expect(search).toHaveCount(1);
        await search.press('Enter');
        const dialog = page.getByRole('dialog', { name: 'Global search' });
        const input = dialog.getByRole('textbox', { name: 'Search admin records' });
        await expect(input).toBeFocused();
        await input.fill('unmatched');
        await expect(dialog.getByText('No matching admin records found.')).toBeVisible();
        await input.press('Escape');
        await expect(search).toBeFocused();
      }
    });

    test('Device Catalog page renders tab navigation exactly once', async ({ page }) => {
      // Ensure the page is loaded
      await page.waitForSelector('text=Device Categories');

      // Rule: Shared UI components such as module tabs must be rendered only once at the page layout level.
      const tablists = await page.getByRole('tablist');
      const count = await tablists.count();

      expect(count).toBe(1);
    });

    test('Shared tab labels appear only once within the tablist', async ({ page }) => {
      const tablist = page.getByRole('tablist');

      // Check for specific tab labels, waiting for them to be visible (auto-waits!)
      await expect(tablist.getByText('Device Categories', { exact: true })).toBeVisible();
      await expect(tablist.getByText('Brands', { exact: true })).toBeVisible();
      await expect(tablist.getByText('Models', { exact: true })).toBeVisible();

      // Now that they are loaded, assert their exact counts
      expect(await tablist.getByText('Device Categories', { exact: true }).count()).toBe(1);
      expect(await tablist.getByText('Brands', { exact: true }).count()).toBe(1);
      expect(await tablist.getByText('Models', { exact: true }).count()).toBe(1);
    });

    test('Active tab content is properly nested under its own section header', async ({ page }) => {
      // The main page header should be "Device Catalog" (H1) inside main content
      const pageHeader = page.getByRole('main').getByRole('heading', { level: 1 });
      await expect(pageHeader).toHaveText('Device Catalog');

      // The active tab content header should be "Categories" (H2) inside main content
      const sectionHeader = page.getByRole('main').getByRole('heading', { level: 2 });
      await expect(sectionHeader).toContainText('Categories');
    });
  });
});
