import { expect, test } from "@playwright/test";
import { envelope, fulfillJson, installAuthenticatedUserApiMocks, seedAuthenticatedUserSession } from "./fixtures/authenticatedUserSession";
import { installForensicRoutes } from "./forensicRoutes";
import { reviewListings } from "./fixtures/userExperience";

test.beforeEach(async ({ page, context }) => {
  await seedAuthenticatedUserSession(context);
  await installForensicRoutes({ page });
  await installAuthenticatedUserApiMocks(page);
  await page.route("**/api/v1/chat/list**", route => fulfillJson(route, envelope([])));
  await page.route("**/socket.io/**", route => route.abort());
  await page.setViewportSize({ width: 375, height: 629 });
});

for (const [direction, entry] of [["back", "profile"], ["forward", "profile"], ["back", "settings"]] as const) {
  test(`browser ${direction} from ${entry} protects profile edits and preserves the history entry`, async ({ page }) => {
    await page.goto(`/account/${entry}`);
    const field = page.getByLabel("Full name");
    const menu = page.getByRole("navigation", { name: "Account options" });
    const dialog = page.getByRole("alertdialog", { name: "Discard Unsaved Changes?" });
    const leave = () => direction === "back" ? page.goBack() : page.goForward();

    await page.getByRole("button", { name: "More", exact: true }).click();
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

test("a failed favorites read retries once across grid and list without writing", async ({ page }) => {
  const listing = { ...reviewListings[0]!, images: [] };
  let offline = true;
  const requests: string[] = [];
  await page.route("**/api/v1/users/saved-ads**", route => {
    requests.push(route.request().method());
    return offline
      ? fulfillJson(route, { success: false, message: "Unavailable" }, 503)
      : fulfillJson(route, envelope([listing]));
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
  expect(requests).toEqual(Array(failedReads + 1).fill("GET"));
});
