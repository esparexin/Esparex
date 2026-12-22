import { expect, test } from '@playwright/test';
import { buildAdminPayload } from './catalogRequestFixtures';

test('broadcasts preserve failed drafts, avoid blind replay and distinguish acceptance from scheduling', async ({ page, baseURL }) => {
  await page.context().addCookies([{ name: 'admin_token', value: 'e2e-admin-token', url: new URL('/', baseURL).href }]);
  let attempts = 0;
  const counts = { successCount: 0, failureCount: 0, skippedCount: 0 };
  await page.route('**/api/v1/admin/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/me')) return route.fulfill({ json: buildAdminPayload() });
    if (path.endsWith('/csrf-token')) return route.fulfill({ json: { csrfToken: 'test-csrf' } });
    if (!path.endsWith('/notifications/send')) return route.fulfill({ json: { success: true, data: [] } });
    attempts++;
    if (attempts === 2) return route.abort('failed');
    const { sendAt } = route.request().postDataJSON();
    const data = sendAt ? { status: 'pending', sendAt: new Date(sendAt).toISOString() }
      : attempts === 1 ? { ...counts, status: 'failed' }
      : attempts === 3 ? { ...counts, status: 'sent', skippedCount: 1 }
      : attempts === 4 ? { ...counts, status: 'failed', failureCount: 1 }
      : attempts === 5 ? { status: 'sent' }
      : { ...counts, status: 'sent', successCount: 1, failureCount: attempts === 6 ? 1 : 0 };
    return route.fulfill({ json: {
      success: true, data: { id: String(attempts), ...data }, error: null,
      meta: { path, timestamp: new Date().toISOString() },
    } });
  });

  await page.goto('/notifications');
  const title = page.getByPlaceholder('What’s new today?');
  const message = page.getByPlaceholder('Type your message here...');
  const send = page.getByRole('button', { name: 'Send Broadcast' });
  await title.fill('Test update');
  await message.fill('Test body');
  await send.click();
  await expect(page.getByText(/No notification was sent/)).toBeVisible();
  await expect(title).toHaveValue('Test update');
  await send.click();
  await expect(page.getByText(/Check broadcast history/)).toBeVisible();
  expect(attempts).toBe(2);
  await expect(message).toHaveValue('Test body');
  await send.click();
  await expect(page.getByText(/All recipients were skipped/)).toBeVisible();
  await send.click();
  await expect(page.getByText(/Broadcast unconfirmed/)).toBeVisible();
  await send.click();
  await expect(page.getByText(/Broadcast unconfirmed/)).toBeVisible();
  await send.click();
  await expect(page.getByText('Accepted: 1. Skipped: 0. Failed: 1. Check broadcast history.')).toBeVisible();
  await title.fill('Next update');
  await message.fill('New message');
  await send.click();
  await expect(page.getByText('Broadcast accepted for processing.')).toBeVisible();
  await expect(title).toHaveValue('');
  await title.fill('Scheduled update');
  await message.fill('Future message');
  await page.locator('input[type=datetime-local]').fill('2099-01-01T10:30');
  await page.getByRole('button', { name: 'Schedule Broadcast' }).click();
  await expect(page.getByText('Notification scheduled successfully.')).toBeVisible();
  expect(attempts).toBe(8);
});
