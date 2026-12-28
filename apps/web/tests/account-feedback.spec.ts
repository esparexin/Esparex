import { expect, test } from "@playwright/test";
import { envelope, fulfillJson, installAuthenticatedUserApiMocks, seedAuthenticatedUserSession, smokeUser } from "./fixtures/authenticatedUserSession";
import { runAxeScan } from "./helpers/axeHelper";

test.beforeEach(async ({ page, context }) => {
  await seedAuthenticatedUserSession(context);
  await page.route("**/socket.io/**", route => route.abort());
  await installAuthenticatedUserApiMocks(page);
  await page.route("**/api/v1/chat/list**", route => fulfillJson(route, envelope([])));
});

test("profile retains a rejected edit and retries once without a popup", async ({ page }) => {
  const name = "Updated Seller";
  const requests: string[] = [];
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/v1/users/me", async route => {
    if (route.request().method() !== "PATCH") return route.fallback();
    requests.push(route.request().postData() ?? "");
    if (requests.length === 1) {
      return fulfillJson(route, { success: false, message: "Validation failed" }, 422);
    }
    await pending;
    return fulfillJson(route, envelope({ ...smokeUser, name }));
  });
  await page.goto("/account/profile");
  const field = page.getByLabel("Full name");
  const businessName = page.getByLabel("Business Name");
  await businessName.fill("Edited name");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(businessName).toBeFocused();
  await expect(page.getByText(/Edit your business name under Business/)).toBeVisible();
  expect(requests).toHaveLength(0);
  await businessName.fill("");
  await field.fill(name);
  const saved = page.getByText("Profile saved", { exact: true });
  const save = page.getByRole("button", { name: "Save changes" });
  await save.click();
  await expect(page.getByRole("alert").filter({ hasText: "Couldn’t save" })).toBeVisible();
  await expect(field).toHaveValue(name);
  await expect(saved).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const retry = page.getByRole("button", { name: "Try again" });
  await expect.poll(() => retry.evaluate(button => {
    const box = button.getBoundingClientRect();
    return button.contains(document.elementFromPoint(box.left + box.width / 2, box.bottom - 1));
  })).toBe(true);
  await retry.click();
  await expect(page.getByRole("button", { name: "Saving..." })).toBeDisabled();
  await expect(field).toBeDisabled();
  await field.evaluate(input => input.closest("form")?.requestSubmit());
  release();
  await expect(saved).toBeVisible();
  await expect(save).toBeDisabled();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(requests).toHaveLength(2);
  for (const body of requests) expect(body).toContain(name);
  await field.fill("Another edit");
  await expect(saved).toHaveCount(0);
});

test("profile shows the owner’s rejection guidance and opens review", async ({ page }) => {
  const rejectionReason = "Review the registered name. " + "A".repeat(80);
  await page.route("**/api/v1/users/me", route => fulfillJson(route, envelope({ ...smokeUser, businessStatus: "rejected" })));
  await page.route("**/api/v1/businesses/me", route => fulfillJson(route, envelope({
    id: smokeUser.locationId, sellerId: { id: smokeUser.id }, status: "rejected", rejectionReason,
  })));
  await page.route("**/api/v1/businesses/me/stats", route => fulfillJson(route, envelope({})));
  await page.goto("/account/profile");
  const banner = page.locator("aside[role=status]");
  await expect(banner).toContainText(rejectionReason);
  expect(await banner.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  const review = banner.getByRole("button", { name: "Review application" });
  expect((await review.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  const scan = await runAxeScan(page, { include: ["aside[role=status]", "form:has(#profile-name)"] });
  expect(scan.violations.filter(v => v.impact === "serious" || v.impact === "critical"), scan.report).toEqual([]);
  await review.click();
  await expect(page.getByText("Reason for rejection")).toBeVisible();
  await expect(page.getByText(rejectionReason, { exact: false })).toBeVisible();
});

test("a different seller’s rejection reason never appears on the account", async ({ page }) => {
  await page.route("**/api/v1/users/me", route => fulfillJson(route, envelope({ ...smokeUser, businessStatus: "rejected" })));
  await page.route("**/api/v1/businesses/me", route => fulfillJson(route, envelope({
    sellerId: "another-seller", status: "rejected", rejectionReason: "Private review note",
  })));
  const received = page.waitForResponse("**/api/v1/businesses/me");
  await page.goto("/account/profile");
  await received;
  await expect(page.locator("aside[role=status]")).toContainText("Review your details");
  await expect(page.getByText("Private review note")).toHaveCount(0);
});

test("a denied photo removal stays pending without announcing success", async ({ page }) => {
  await page.route("**/api/v1/users/me", route => {
    if (route.request().method() !== "PATCH") {
      return fulfillJson(route, envelope({ ...smokeUser, profilePhoto: "/profile.png" }));
    }
    expect(route.request().postData()).toContain('name="removePhoto"');
    return fulfillJson(route, { success: false, message: "Forbidden" }, 403);
  });
  await page.goto("/account/profile");
  await page.getByRole("button", { name: "Remove photo" }).click();
  const pending = page.getByText("Save changes to remove your photo.");
  await expect(pending).toBeVisible();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("button", { name: "Try again" })).toBeEnabled();
  await expect(pending).toBeVisible();
  await expect(page.getByText("Profile saved")).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("invalid profile controls use the error border and focus in page order", async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/account/profile");
  const name = page.getByLabel("Full name");
  const email = page.locator("#profile-email");
  const gstin = page.locator("#profile-gstin");
  const save = page.getByRole("button", { name: "Save changes" });
  await name.fill("");
  await email.fill("seller@");
  await gstin.fill("27AB");
  await save.click();
  await expect(name).toBeFocused();
  await expect(name).toHaveAccessibleDescription("Enter your full name.");
  await expect(email).toHaveAccessibleDescription("Enter a valid email address.");
  await expect(gstin).toHaveAccessibleDescription("Enter a valid GSTIN.");
  const invalid = page.locator('input[aria-invalid="true"]');
  await expect(invalid).toHaveCount(3);
  const errorColor = await page.getByText("Enter your full name.", { exact: true }).evaluate(el => getComputedStyle(el).color);
  for (const input of [name, email, gstin]) await expect(input).toHaveCSS("border-color", errorColor);
  const label = page.locator('label[for="profile-name"]');
  await expect.poll(() => label.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(rect.left + 1, rect.top + 1));
  })).toBe(true);
  await name.fill("Demo Seller");
  await expect(name).not.toHaveCSS("border-color", errorColor);
  await expect(invalid).toHaveCount(2);
  await save.click();
  await expect(email).toBeFocused();
  await expect(name).toHaveValue("Demo Seller");
  await expect(page.getByRole("button", { name: "Try again" })).toHaveCount(0);
});

test("field details focus the first visible control and a network failure marks none", async ({ page }) => {
  let attempts = 0;
  await page.route("**/api/v1/users/me", route => {
    if (route.request().method() !== "PATCH") return route.fallback();
    if (++attempts > 1) return route.abort("internetdisconnected");
    return fulfillJson(route, {
      success: false, status: 400, error: "Validation failed",
      details: ["unrelated", "gstin", "email"].map(field => ({ field, message: "Technical detail" })),
    }, 400);
  });
  await page.goto("/account/profile");
  const email = page.locator("#profile-email");
  const gstin = page.locator("#profile-gstin");
  const save = page.getByRole("button", { name: "Save changes" });
  await email.fill("seller@example.test");
  await save.click();
  await expect(email).toBeFocused();
  await expect(email).toHaveAccessibleDescription("Check your email.");
  await expect(gstin).toHaveAccessibleDescription("Check your GSTIN.");
  await expect(page.getByText("Technical detail")).toHaveCount(0);
  await email.fill("changed@example.test");
  await gstin.fill("27AAAAA0000A1Z5");
  await expect(page.locator('input[aria-invalid="true"]')).toHaveCount(0);
  await save.click();
  await expect(page.getByText("Check your internet connection.", { exact: true })).toBeVisible();
  await expect(page.locator('input[aria-invalid="true"]')).toHaveCount(0);
  await expect(email).toHaveValue("changed@example.test");
  expect(attempts).toBe(2);
});

test("settings keeps focus and retries a failed change once without a popup", async ({ page }) => {
  const preferences = { enabled: false, instantAlerts: false, promotions: false };
  const requested = { ...preferences, enabled: true };
  const writes: unknown[] = [];
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/v1/users/me", async route => {
    if (route.request().method() === "PATCH") {
      writes.push(route.request().postDataJSON());
      if (writes.length === 1) return fulfillJson(route, { success: false, message: "Service unavailable" }, 500);
      await pending;
      preferences.enabled = true;
    }
    return fulfillJson(route, envelope({ ...smokeUser, notificationSettings: preferences }));
  });
  await page.goto("/account/settings");
  const region = page.getByRole("region", { name: "Notification Settings" });
  const toggle = region.getByRole("switch");
  const retry = region.getByRole("button", { name: "Try again" });
  const status = region.getByRole("status");
  const dialog = page.locator('[role=dialog][data-state=open]');
  await expect(toggle).not.toBeChecked();
  expect(await toggle.evaluate(el => {
    const box = el.getBoundingClientRect();
    const y = box.top + box.height / 2;
    return box.width >= 44 && [-21.5, 21.5].every(dy =>
      el.contains(document.elementFromPoint(box.left + box.width / 2, y + dy)));
  })).toBe(true);
  await toggle.press("Space");
  await expect(region.getByRole("alert")).toHaveText("Couldn’t turn on notifications.");
  await expect(toggle).toBeFocused();
  await expect(toggle).not.toBeChecked();
  await expect(status).toBeEmpty();
  await expect(dialog).toHaveCount(0);
  expect(writes).toEqual([{ notificationSettings: requested }]);
  expect((await retry.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  const scan = await runAxeScan(page, { include: ["section:has([role=switch])"] });
  expect(scan.violations.filter(v => v.impact === "serious" || v.impact === "critical"), scan.report).toEqual([]);

  await retry.click();
  await expect(status).toHaveText("Saving…");
  await expect(toggle).toBeFocused();
  await expect(toggle).toBeDisabled();
  await page.keyboard.press("Space");
  await expect(toggle).not.toBeChecked();
  release();
  await expect(status).toContainText("Notifications turned on.");
  await expect(toggle).toBeChecked();
  await expect(toggle).toBeFocused();
  await expect(toggle).toBeEnabled();
  await expect(region.getByRole("alert")).toHaveCount(0);
  await expect(dialog).toHaveCount(0);
  expect(writes).toEqual(Array(2).fill({ notificationSettings: requested }));
});

test("account menu returns to the selected action and protects profile edits", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 629 });
  await page.goto("/account/profile");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  const menu = page.getByRole("navigation", { name: "Account options" });
  const settings = menu.getByRole("button", { name: /^Settings/ });
  await settings.click();
  await expect(page).toHaveURL(/account\/settings$/);
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(settings).toBeFocused();
  await menu.getByRole("button", { name: /View and edit profile/ }).click();
  await expect(page).toHaveURL(/account\/profile$/);
  await page.getByLabel("Full name").fill("Edited profile");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByRole("alertdialog", { name: "Discard Unsaved Changes?" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByLabel("Full name")).toHaveValue("Edited profile");
});
