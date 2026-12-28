import { expect, test, type Page } from "@playwright/test";
import { savedAdsPage, envelope, fulfillJson, installAuthenticatedUserApiMocks, seedAuthenticatedUserSession } from "./fixtures/authenticatedUserSession";
import { installForensicRoutes } from "./forensicRoutes";
import { runAxeScan } from "./helpers/axeHelper";
import { reviewListings } from "./fixtures/userExperience";

test.beforeEach(async ({ page, context }) => {
  await seedAuthenticatedUserSession(context);
  await installForensicRoutes({ page });
  await installAuthenticatedUserApiMocks(page);
  await page.route("**/api/v1/chat/list**", route => fulfillJson(route, envelope([])));
  await page.route("**/socket.io/**", route => route.abort());
  await page.setViewportSize({ width: 375, height: 629 });
});

test("account footer follows the menu, profile and child history", async ({ page }) => {
  await page.goto("/");
  const footer = page.getByRole("navigation", { name: "Mobile footer navigation" });
  await footer.getByRole("link", { name: "Account" }).click();
  const menu = page.getByRole("navigation", { name: "Account options" });
  await expect(menu).toBeVisible();
  await expect(footer.locator('[aria-current="page"]')).toHaveText("Account");
  const scan = await runAxeScan(page, { include: ["[data-mobile-footer]"] });
  expect(scan.violations, scan.report).toEqual([]);
  await menu.getByRole("button", { name: /View and edit profile/ }).click();
  await expect(page.getByLabel("Full name")).toBeVisible();
  await footer.getByRole("button", { name: "Account" }).click();
  await menu.getByRole("button", { name: /^Settings/ }).click();
  await expect(page).toHaveURL(/account\/settings$/);
  await expect(footer.locator('[aria-current="page"]')).toHaveText("Account");
  await page.goBack();
  await expect(menu).toBeVisible();
  await footer.getByRole("button", { name: /Chat/ }).click();
  await expect(footer.locator('[aria-current="page"]')).toHaveText(/Chat/);
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(menu).toBeVisible();
  await expect(footer.locator('[aria-current="page"]')).toHaveText("Account");
});

for (const [direction, entry] of [["back", "profile"], ["forward", "profile"], ["back", "settings"]] as const) {
  test(`browser ${direction} from ${entry} protects profile edits and preserves the history entry`, async ({ page }) => {
    await page.goto(`/account/${entry}`);
    const field = page.getByLabel("Full name");
    const menu = page.getByRole("navigation", { name: "Account options" });
    const dialog = page.getByRole("alertdialog", { name: "Discard Unsaved Changes?" });
    const leave = () => direction === "back" ? page.goBack() : page.goForward();

    await page.getByRole("button", { name: "Back", exact: true }).click();
    await expect(menu).toBeVisible();
    if (direction === "forward") await page.goBack();
    else await menu.getByRole("button", { name: /View and edit profile/ }).click();

    await expect(page).toHaveURL(/account\/profile$/);
    await field.fill("Edited profile");
    await leave();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/account\/profile$/);
    await expect(field).toHaveValue("Edited profile");

    await leave();
    await dialog.getByRole("button", { name: "Discard", exact: true }).click();
    await expect(menu).toBeVisible();
    await expect(page).toHaveURL(`/account/${entry}#more`);
    if (direction === "forward") await page.goBack();
    else await page.goForward();
    await expect(field).toBeVisible();
    await expect(field).not.toHaveValue("Edited profile");
  });
}

test("saved listings follow the latest status and expired items can still be removed", async ({ page }) => {
  const part = { ...reviewListings[2]!, images: [], status: "expired" };
  const device = { ...reviewListings[0]!, images: [], status: "live" };
  let rows = [part, device];
  let pause: Promise<void> | undefined;
  await page.route("**/api/v1/users/saved-ads**", async route => {
    if (route.request().method() === "DELETE") {
      expect(route.request().url()).toContain(`/saved-ads/${part.id}`);
      rows = [];
      return fulfillJson(route, envelope({}));
    }
    await pause;
    return fulfillJson(route, savedAdsPage(rows, 1, rows.length, 50));
  });
  await page.goto("/account/saved");
  const card = page.getByRole("article", { name: part.title });
  const live = page.getByRole("article", { name: device.title });
  await expect(live.getByRole("link")).toHaveAttribute("href", new RegExp(device.id));
  await expect(card.getByText("Expired")).toBeVisible();
  await expect(card.getByRole("link")).toHaveCount(0);
  await card.getByText(part.title).click();
  await expect(page).toHaveURL(/account\/saved$/);
  const scan = await runAxeScan(page, { include: ["article"] });
  expect(scan.violations, scan.report).toEqual([]);
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByRole("navigation", { name: "Account options" })).toBeVisible();
  rows = [{ ...part, status: "live" }];
  let release!: () => void;
  pause = new Promise<void>(resolve => { release = resolve; });
  await page.getByRole("button", { name: /Saved Ads/ }).click();
  await expect(card.getByText("Expired")).toBeVisible();
  await expect(live).toBeVisible();
  await expect(live.getByRole("link")).toHaveCount(0);
  release();
  await expect(card.getByRole("link")).toHaveAttribute("href", new RegExp(part.id));
  await expect(live).toHaveCount(0);
  rows = [part];
  await page.reload();
  await card.getByRole("button", { name: "Remove from favorites" }).press("Enter");
  await expect(page.getByText("No saved ads yet")).toBeVisible();
});

test("a failed favorites read retries once across grid and list without writing", async ({ page }) => {
  await verifyFavoritesRetry(page, 1);
});

test("a failed favorites second page retries once without publishing partial results", async ({ page }) => {
  await verifyFavoritesRetry(page, 2);
});

async function verifyFavoritesRetry(page: Page, failedPage: 1 | 2) {
  const listing = { ...reviewListings[0]!, images: [] };
  let offline = true;
  const requests: string[] = [];
  await page.route("**/api/v1/users/saved-ads**", route => {
    const pageNumber = Number(new URL(route.request().url()).searchParams.get("page"));
    requests.push(route.request().method());
    if (failedPage === 2 && pageNumber === 1) return fulfillJson(route, savedAdsPage([reviewListings[1]], 1, 2, 1));
    return offline
      ? fulfillJson(route, { success: false, message: "Unavailable" }, 503)
      : fulfillJson(route, savedAdsPage([listing], pageNumber, failedPage, 1));
  });
  await page.route(/\/api\/v1\/listings(\?.*)?$/, route => fulfillJson(route, envelope([listing])));
  await page.goto("/search");
  const retry = page.getByRole("button", { name: "Retry loading favorites" });
  await expect(retry).toBeVisible();
  const failedReads = requests.length;
  await page.getByRole("button", { name: "Switch to list view" }).click();
  await expect(retry).toBeVisible();
  expect(requests).toHaveLength(failedReads);
  offline = false;
  await retry.click();
  const saved = page.getByRole("button", { name: "Remove from favorites" });
  await expect(saved).toBeVisible();
  await page.getByRole("button", { name: "Switch to grid view" }).click();
  await expect(saved).toBeVisible();
  expect(requests).toEqual(Array(failedReads + failedPage).fill("GET"));
}

test("a failed plans catalog retries without a wallet request", async ({ page }) => {
  let available = false;
  const walletReads: string[] = [];
  await page.route("**/api/v1/payments/account/plans-wallet**", route => {
    walletReads.push(route.request().method());
    return fulfillJson(route, { success: false }, 503);
  });
  await page.route("**/api/v1/payments/plans**", route => available
    ? fulfillJson(route, envelope([]))
    : fulfillJson(route, { success: false, message: "Unavailable" }, 503));
  await page.goto("/account/plans");
  await expect(page.getByText("Unable to load plans.")).toBeVisible();
  await expect(page.getByRole("group", { name: "Plan Categories" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Dismiss notification" })).toHaveCount(0);
  available = true;
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(page.getByRole("group", { name: "Plan Categories" })).toBeVisible();
  expect(walletReads).toEqual([]);
});

test("unavailable posting entitlements retry without showing exhaustion", async ({ page }) => {
  await page.route("**/api/v1/entitlements/posting**", route =>
    fulfillJson(route, { success: false, message: "Unavailable" }, 503), { times: 1 });
  await page.goto("/");
  await page.getByRole("button", { name: "Create a new listing" }).click();
  await expect(page.getByText("Unable to confirm your posting balance.")).toBeVisible();
  await expect(page.getByText("No Ad Posting Slots Remaining")).toHaveCount(0);
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(page.getByRole("button", { name: /Continue/ })).toBeVisible();
});
