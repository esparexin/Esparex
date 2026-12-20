import { createRequire } from 'node:module';
import { expect, test } from '@playwright/test';
import {
  AUTH_COOKIE, buildAdminPayload, paginated, catalogRequestItems, catalogRequestPage, bulkRequestSuccess,
} from './catalogRequestFixtures';

const { ADMIN_ROUTES, ADMIN_API_V1_BASE_PATH }: typeof import('@esparex/shared') = createRequire(import.meta.url)('@esparex/shared');

test.beforeEach(async ({ page }) => {
  let signedIn = false;
  const admin = buildAdminPayload();
  await page.route(`**${ADMIN_API_V1_BASE_PATH}/**`, async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path.endsWith(ADMIN_ROUTES.CSRF_TOKEN)) return route.fulfill({ json: { csrfToken: 'test-token' } });
    if (path.endsWith(ADMIN_ROUTES.LOGIN) && request.method() === 'POST') {
      signedIn = true;
      return route.fulfill({ headers: { 'set-cookie': AUTH_COOKIE }, json: admin });
    }
    if (path.endsWith(ADMIN_ROUTES.ME) && signedIn) return route.fulfill({ json: admin });
    if (path.endsWith(ADMIN_ROUTES.CATALOG_REQUESTS) && request.method() === 'GET') {
      return route.fulfill({ json: catalogRequestPage(catalogRequestItems, path) });
    }
    if (path.endsWith(ADMIN_ROUTES.CATEGORIES)) {
      return route.fulfill({ json: paginated([{ id: '65fa29c9d2c1f2e165fa29d1', name: 'Phones' }]) });
    }
    if (path.endsWith(ADMIN_ROUTES.BRANDS)) {
      return route.fulfill({ json: paginated([{ id: '65fa29c9d2c1f2e165fa29e1', name: 'Acme', canonicalName: 'acme' }]) });
    }
    if ((path.endsWith(ADMIN_ROUTES.CATALOG_REQUEST_BULK_REJECT) || path.endsWith(ADMIN_ROUTES.CATALOG_REQUEST_BULK_MARK_DUPLICATE)) && request.method() === 'POST') {
      return route.fulfill({ json: bulkRequestSuccess(path) });
    }
    return route.fulfill({ json: { success: true, data: {} } });
  });

  await page.goto('/login?next=%2Fcatalog-requests');
  await page.getByLabel('Email Address', { exact: true }).fill(admin.data.admin.email);
  await page.getByLabel('Password', { exact: true }).fill('Admin@123456');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page).toHaveURL(/\/categories\?tab=catalog-requests/);
  await expect(page.getByRole('main').getByRole('tab', { name: 'Catalog Requests', selected: true })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Select request for Acme', exact: true }).check();
});

test('bulk reject modal submits mandatory reason', async ({ page }) => {
  const quickRejectButton = page.getByRole('button', { name: 'Quick Reject' });
  await expect(quickRejectButton).toBeEnabled();
  await quickRejectButton.click();

  await expect(page.getByRole('dialog')).toContainText('Bulk Reject Requests');
  await page.getByPlaceholder('Explain why these requests are being rejected').fill('Invalid naming format');
  const submitted = page.waitForRequest(req => req.method() === 'POST' && req.url().endsWith(ADMIN_ROUTES.CATALOG_REQUEST_BULK_REJECT));
  await page.getByRole('button', { name: 'Reject Selected' }).click();

  expect((await submitted).postDataJSON()).toMatchObject({
    requestIds: ['65fa29c9d2c1f2e165fa29c1'], reason: 'Invalid naming format',
  });
});

test('bulk duplicate modal submits selected canonical target', async ({ page }) => {
  const quickDuplicateButton = page.getByRole('button', { name: 'Quick Duplicate' });
  await expect(quickDuplicateButton).toBeEnabled();
  await quickDuplicateButton.click();

  await expect(page.getByRole('dialog')).toContainText('Bulk Mark As Duplicate');
  await page.getByPlaceholder('Type at least 2 characters to search brands').fill('Ac');
  await page.getByRole('button', { name: /Acme/i }).first().click();
  const submitted = page.waitForRequest(req => req.method() === 'POST' && req.url().endsWith(ADMIN_ROUTES.CATALOG_REQUEST_BULK_MARK_DUPLICATE));
  await page.getByRole('button', { name: 'Mark Selected' }).click();

  expect((await submitted).postDataJSON()).toMatchObject({
    requestIds: ['65fa29c9d2c1f2e165fa29c1'], duplicateOfId: '65fa29c9d2c1f2e165fa29e1',
  });
});
