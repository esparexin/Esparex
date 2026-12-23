import { expect, test } from "@playwright/test";
import { envelope, fulfillJson, installAuthenticatedUserApiMocks, seedAuthenticatedUserSession, smokeUser } from "./fixtures/authenticatedUserSession";
import { runAxeScan } from "./helpers/axeHelper";

test.beforeEach(async ({ page, context }) => {
  await seedAuthenticatedUserSession(context);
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
  await expect(page.getByText(/Change your business name under Business/)).toBeVisible();
  expect(requests).toHaveLength(0);
  await businessName.fill("");
  await field.fill(name);
  const saved = page.getByText("Profile saved", { exact: true });
  const save = page.getByRole("button", { name: "Save changes" });
  await save.click();
  await expect(page.getByRole("alert").filter({ hasText: "Your edits are still here" })).toBeVisible();
  await expect(field).toHaveValue(name);
  await expect(saved).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const retry = page.getByRole("button", { name: "Try saving again" });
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
  await expect(page.getByRole("button", { name: "Try saving again" })).toBeEnabled();
  await expect(pending).toBeVisible();
  await expect(page.getByText("Profile saved")).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
