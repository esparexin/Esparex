import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { installAuthenticatedUserApiMocks, seedAuthenticatedUserSession } from "./fixtures/authenticatedUserSession";
import { installPostAdCatalogMocks, installPostAdMutationMocks, smokeCategory, CATEGORY_ID, BRAND_ID, MODEL_ID } from './postAdCatalogFixtures';
import { withRuntimeEvidence } from './postAdRuntimeEvidence';

test.use({ video: "on", trace: "retain-on-failure", screenshot: "only-on-failure" });

async function installPostAdSmokeMocks(
  page: Page,
  captures = { listings: [] } as {
    listings: Record<string, unknown>[];
  }
) {
  await seedAuthenticatedUserSession(page.context());
  await installAuthenticatedUserApiMocks(page);
  await installPostAdCatalogMocks(page);
  await installPostAdMutationMocks(page, captures);
  return captures;
}

async function openPostAd(page: Page) {
  await page.goto("/post-ad", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Post Ad" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("button", { name: smokeCategory.name, pressed: false })).toBeVisible();
}

async function selectCategory(page: Page) {
  await page.getByRole("button", { name: smokeCategory.name, pressed: false }).click();
}

async function selectApprovedBrandAndModel(page: Page) {
  await page.getByPlaceholder(/Search or select brand/i).fill("Apple");
  await page.getByRole("option", { name: "Apple" }).click();
  await expect(page.getByRole("combobox", { name: /Search or select brand/i })).toHaveValue("Apple");

  await page.getByPlaceholder(/Search model/i).fill("iPhone");
  await page.getByRole("option", { name: "iPhone 14" }).click();
  await expect(page.getByRole("combobox", { name: /Search model/i })).toHaveValue("iPhone 14");
}

async function completeIdentitySteps(page: Page) {
  await selectCategory(page);
  await selectApprovedBrandAndModel(page);

  const parts = page.getByRole("button", { name: "Working Spare Parts" });
  await parts.click();
  await page.getByRole("option", { name: "Battery" }).click();
  await expect(page.getByRole("button", { name: "Remove Battery" })).toBeVisible();
  await parts.click();
  await page.getByRole("radio", { name: "Power On" }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.locator('[data-testid="step-two-fields"]')).toBeVisible();
}

async function attachSmokeScreenshot(page: Page, testInfo: TestInfo, name: string) {
  await page.screenshot({
    path: testInfo.outputPath(`${name}.png`),
    fullPage: true,
  });
}

test.describe("Post Ad authenticated smoke", () => {
  test("opens the guarded Post Ad wizard with an authenticated session", async ({ page }, testInfo) =>
    withRuntimeEvidence(page, testInfo, async () => {
      await installPostAdSmokeMocks(page);
      await openPostAd(page);

      await expect(page.getByLabel("Close")).toBeVisible();
      await attachSmokeScreenshot(page, testInfo, "post-ad-authenticated-step-1");
    }));

  test("loads approved catalog data and submits a listing without runtime failures", async ({ page }, testInfo) =>
    withRuntimeEvidence(page, testInfo, async () => {
      const captures = await installPostAdSmokeMocks(page);
      await openPostAd(page);
      await completeIdentitySteps(page);

      await page.getByPlaceholder(/iPhone 13 Pro/i).fill("iPhone 14 Pro Max with display issue");
      await page
        .getByPlaceholder(/Describe the condition/i)
        .fill("Smoke test listing with a working battery and a display issue. Includes charger and original box.");

      const imageBytes = Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=",
        "base64"
      );
      await page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last()).first().setInputFiles({
        name: "post-ad-smoke.png",
        mimeType: "image/png",
        buffer: imageBytes,
      });
      await expect(page.getByAltText("Photo 1", { exact: true })).toBeVisible({ timeout: 10_000 });

      await expect(page.getByLabel(/Selected location Hyderabad/i)).toBeVisible({ timeout: 10_000 });
      await page.getByPlaceholder("Enter amount").fill("50000");

      await attachSmokeScreenshot(page, testInfo, "post-ad-authenticated-ready-to-submit");
      await page.getByRole("dialog").getByRole("button", { name: "Post Ad", exact: true }).click();

      // 10. Verify Success Screen
      await expect(page.getByText("Device Submitted", { exact: true })).toBeVisible({ timeout: 20_000 });
      expect(captures.listings).toHaveLength(1);
      expect(captures.listings[0]).toMatchObject({
        categoryId: CATEGORY_ID,
        brandId: BRAND_ID,
        modelId: MODEL_ID,
        price: 50000,
      });
    }));

  // Removed user brand/model suggestion tests as they are now disabled.
});
