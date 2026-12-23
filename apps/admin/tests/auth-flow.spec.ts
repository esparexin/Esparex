import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { expect, test } from "@playwright/test";

import { buildAdminPayload, CLEAR_AUTH_COOKIE } from './catalogRequestFixtures';
const ADMIN_BASE_URL = process.env.ADMIN_FRONTEND_BASE_URL || "http://127.0.0.1:3001";

test("redirects unauthenticated dashboard access to login", async ({ page }) => {
  await page.route("**/api/v1/admin/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/me")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: {} })
      });
      return;
    }
    if (path.endsWith("/stats")) {
      await route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ success: false, error: "Unauthorized" })
      });
      return;
    }
    await route.fulfill({
      status: 404,
      contentType: "application/json",
      body: JSON.stringify({ success: false, error: "Not mocked" })
    });
  });

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);
});

test("login labels and validation messages identify the correct inputs", async ({ page }) => {
  await page.route("**/api/v1/admin/**", route => route.fulfill({ status: 401, json: { success: false } }));
  await page.goto("/login");
  const email = page.getByLabel("Email Address", { exact: true });
  const password = page.getByLabel("Password", { exact: true });
  await page.getByText("Password", { exact: true }).click();
  await expect(password).toBeFocused();
  await page.getByRole("button", { name: "Show password" }).press("Enter");
  await expect(password).toHaveAccessibleName("Password");
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(email).toBeFocused();
  await expect(email).toHaveAccessibleDescription(/.+/);
  await expect(password).toHaveAccessibleDescription("Password is required.");

  await page.setViewportSize({ width: 320, height: 844 });
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  await expect(page.getByRole("link", { name: "Forgot password?" })).toBeInViewport();
  expect(await page.locator("form").evaluate(form => form.scrollWidth <= form.clientWidth)).toBe(true);
});

test("supports login, safe redirect handling, and logout", async ({ page }) => {
  let isLoggedIn = true;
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

  await page.route("**/api/v1/admin/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const method = request.method();

    if (path.endsWith("/logout") && method === "POST") {
      isLoggedIn = false;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        headers: { "set-cookie": CLEAR_AUTH_COOKIE },
        body: JSON.stringify({ success: true, data: { message: "Logged out" } })
      });
      return;
    }

    if (path.endsWith("/me")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(isLoggedIn ? buildAdminPayload() : { success: true, data: {} })
      });
      return;
    }

    if (path.endsWith("/stats")) {
      await route.fulfill({
        status: isLoggedIn ? 200 : 401,
        contentType: "application/json",
        body: JSON.stringify(
          isLoggedIn
            ? { success: true, data: { pendingAds: 2, totalUsers: 8 } }
            : { success: false, error: "Unauthorized" }
        )
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ success: true, data: {} })
    });
  });

  await page.goto("/login?next=https%3A%2F%2Fevil.example");
  // Already-authenticated admin visiting login with external next must be redirected
  // to an internal-safe path (/dashboard).
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "System Overview" })).toBeVisible();

  await page.getByRole("button", { name: "Logout" }).click();
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);
});

test("password recovery validates both steps and submits only the password", async ({ page }) => {
  const { adminRecoveryResponseSchema }: typeof import('@esparex/contracts') = createRequire(import.meta.url)('@esparex/contracts');
  const { ADMIN_ROUTES }: typeof import('@esparex/shared') = createRequire(import.meta.url)('@esparex/shared');
  const token = randomUUID();
  const password = `Aa1${randomUUID()}`;
  const requests: unknown[] = [];
  await page.route("**/api/v1/admin/**", async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith(ADMIN_ROUTES.CSRF_TOKEN)) return route.fulfill({ json: { csrfToken: token } });
    if (!path.endsWith(ADMIN_ROUTES.FORGOT_PASSWORD) && !path.endsWith(ADMIN_ROUTES.RESET_PASSWORD(token))) {
      return route.fulfill({ status: 401, json: { success: false } });
    }
    requests.push(route.request().postDataJSON());
    return route.fulfill({ json: adminRecoveryResponseSchema.parse({
      success: true, data: { message: 'Request accepted' }, error: null, meta: { path, timestamp: new Date().toISOString() },
    }) });
  });
  await page.goto('/forgot-password');
  await page.getByLabel('Email Address', { exact: true }).fill('admin@example.com');
  await page.getByRole('button', { name: 'Send Reset Link' }).press('Enter');
  await expect(page.getByText('Check Your Email', { exact: true })).toBeVisible();
  await page.goto(`/admin/reset-password/${token}`);
  const field = page.getByLabel('New Password', { exact: true });
  const confirm = page.getByLabel('Confirm New Password', { exact: true });
  const submit = page.getByRole('button', { name: 'Update Password' });
  await submit.press('Enter');
  await expect(field).toBeFocused();
  await expect(field).toHaveAccessibleDescription(/at least 8 characters long/);
  await field.fill(password);
  await confirm.fill('different');
  await submit.press('Enter');
  await expect(confirm).toBeFocused();
  await expect(confirm).toHaveAccessibleDescription(/Passwords do not match/);
  await confirm.fill(password);
  await submit.press('Enter');
  await expect(page.getByText('Password Reset Complete', { exact: true })).toBeVisible();
  expect(requests).toEqual([{ email: 'admin@example.com' }, { password }]);
});
