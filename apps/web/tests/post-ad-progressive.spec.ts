import { expect, test, type Page } from "@playwright/test";
import { installUserExperienceFixtures, reviewListings } from "./fixtures/userExperience";
import { simulateKeyboardPan, envelope, seedAuthenticatedUserSession } from "./fixtures/authenticatedUserSession";
import { attachSmokeScreenshot, smokePhoto, preparePhotoPair, checkPhotoTargets, installPostAdSmokeMocks, openPostAd, selectCategory, completeIdentitySteps, smokeCategory, CATEGORY_ID, BRAND_ID, MODEL_ID } from './postAdCatalogFixtures';
import { expectNoAxeViolations } from './helpers/axeHelper';
import { withRuntimeEvidence } from './postAdRuntimeEvidence';
test.use({ video: "on", trace: "retain-on-failure", screenshot: "only-on-failure" });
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
      await page.getByRole("textbox", { name: /Ad Title/i }).fill("iPhone 14 Pro Max with display issue");
      await page
        .getByPlaceholder(/Describe the condition/i)
        .fill("Smoke test listing with a working battery and a display issue. Includes charger and original box.");
      await page.locator('input[type="file"][multiple]').first().setInputFiles(smokePhoto);
      await expect(page.getByAltText("Photo 1", { exact: true })).toBeVisible({ timeout: 10_000 });
      await expect(page.getByLabel(/Selected location Hyderabad/i)).toBeVisible({ timeout: 10_000 });
      await page.getByPlaceholder("Enter amount").fill("50000");
      await attachSmokeScreenshot(page, testInfo, "post-ad-authenticated-ready-to-submit");
      const publish = page.getByRole("dialog").getByRole("button", { name: "Post Ad", exact: true });
      await publish.evaluate(button => button.addEventListener("click", () => button.click(), { once: true }));
      await publish.click();
      await expect(page.getByText("Device Submitted", { exact: true })).toBeVisible({ timeout: 20_000 });
      expect(captures.listings).toHaveLength(1);
      await page.reload();
      await expect(page.getByRole("button", { name: smokeCategory.name, pressed: false })).toBeVisible();
      expect(captures.listings[0]).toMatchObject({
        categoryId: CATEGORY_ID,
        brandId: BRAND_ID,
        modelId: MODEL_ID,
        price: 50000,
      });
    }));
  test("recovers the draft after reload without temporary photo URLs", async ({ page }) => {
    await installPostAdSmokeMocks(page);
    await openPostAd(page);
    await completeIdentitySteps(page);
    const title = page.locator('input[name="title"]');
    await title.fill("My recovered phone listing");
    await page.locator('input[type="file"][multiple]').first().setInputFiles(smokePhoto);
    await expect(page.getByAltText("Photo 1", { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("button", { name: "Remove Battery" })).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(title).toHaveValue("My recovered phone listing");
    await expect(page.getByAltText("Photo 1", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("status").filter({ hasText: /reselect photos/i })).toBeVisible();
  });
  async function verifyPhotoActions(page: Page, input: "keyboard" | "touch") {
    const second = await preparePhotoPair(page);
    const source = await second.getAttribute("src");
    const cover = page.getByRole("button", { name: "Make cover photo 2" });
    const remove = page.getByRole("button", { name: "Remove photo 2 of 2" });
    if (input === "touch") await checkPhotoTargets(cover, remove);
    const activate = (control: typeof cover) => input === "touch" ? control.tap() : control.press("Enter");
    await activate(cover);
    const first = page.getByAltText("Photo 1", { exact: true });
    await expect(first).toHaveAttribute("src", source!);
    await activate(remove);
    await activate(page.getByRole("alertdialog").getByRole("button", { name: "Cancel" }));
    await expect(second).toBeVisible();
    await expect(first).toHaveAttribute("src", source!);
    await activate(remove);
    await activate(page.getByRole("alertdialog").getByRole("button", { name: "Remove" }));
    await expect(second).toHaveCount(0);
    await expect(first).toHaveAttribute("src", source!);
    await expect(page.getByRole("button", { name: "Remove photo 1 of 1" })).toBeFocused();
  }
  test("rejects duplicates and keeps the selected cover when removing another photo", async ({ page }) => {
    await verifyPhotoActions(page, "keyboard");
  });
  test.describe("Photo touch targets", () => {
    test.use({ hasTouch: true });
    for (const width of [320, 375]) test(`cover and removal at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 667 });
      await verifyPhotoActions(page, "touch");
    });
  });
  test("Post Ad keeps manual scroll during keyboard pan", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await installPostAdSmokeMocks(page);
    await openPostAd(page);
    await completeIdentitySteps(page);
    const title = page.locator('input[name="title"]');
    const panel = page.locator("[data-post-ad-scroll]");
    await title.focus();
    await simulateKeyboardPan(page);
    await expect(page.locator("html")).toHaveAttribute("data-keyboard-open", "true");
    await expect(title).toBeInViewport();
    const end = await panel.evaluate(el => { el.scrollTop = el.scrollHeight; return el.scrollTop; });
    expect(end).toBeGreaterThan(0);
    await simulateKeyboardPan(page, { height: 360, offsetTop: 80, toolbar: 54 });
    await expect.poll(() => page.evaluate(() => document.documentElement.style.getPropertyValue("--visual-viewport-offset-top"))).toBe("80px");
    await expect(title).toBeFocused();
    await expect(page.getByRole("dialog").getByRole("button", { name: "Post Ad" })).toBeInViewport({ ratio: 1 });
    expect(await panel.evaluate(el => el.scrollTop)).toBe(end);
  });
});
test.describe("Listing field associations", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test.beforeEach(async ({ page }) => {
    await seedAuthenticatedUserSession(page.context());
    await installUserExperienceFixtures(page);
  });
  test("system dark mode preserves a paid draft across free and light mode", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto(`/edit-ad/${reviewListings[0]!.id}`);
    const price = page.getByRole("textbox", { name: "Set your price" });
    const free = page.getByRole("switch", { name: "Make Free" });
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await expect(price).toHaveValue(String(reviewListings[0]!.price));
    const draft = String(reviewListings[1]!.price);
    await price.fill(draft);
    await free.tap();
    await expect(price).toBeDisabled();
    await expect(price).toHaveValue("0");
    await page.emulateMedia({ colorScheme: "light" });
    await expect(page.locator("html")).toHaveClass(/\blight\b/);
    await free.tap();
    await expect(price).toBeEnabled();
    await expect(price).toHaveValue(draft);
  });
  test("system dark mode exposes empty brands and readable invalid dropdowns", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/post-spare-part-listing");
    await selectCategory(page);
    const dialog = page.getByRole("dialog", { name: "Post Spare Part" });
    const brand = dialog.getByRole("combobox", { name: /Compatible brand/i });
    await brand.tap();
    const sheet = page.getByRole("dialog", { name: "Select a Brand" });
    await sheet.getByRole("combobox").fill("unmatched");
    await expect(sheet.getByRole("option").filter({ hasText: /No matching brands/i })).toBeDisabled();
    await page.keyboard.press("Escape");
    await expect(brand).toBeFocused();
    await dialog.getByRole("button", { name: "Post Spare Part" }).tap();
    const type = dialog.getByRole("combobox", { name: "Spare Part Type" });
    await expect(type).toBeFocused();
    await type.tap();
    await expect(page.getByRole("listbox")).toBeVisible();
    await expectNoAxeViolations(page, { include: ['[data-slot="select-trigger"]'] });
  });
  test("listing fields focus the control named by the label", async ({ page }) => {
    await page.goto(`/edit-ad/${reviewListings[0]!.id}`);
    const dialog = page.getByRole("dialog", { name: "Edit Ad" });
    for (const name of ["Ad Title", "Description", "Set your price"]) {
      await dialog.locator("label").filter({ hasText: name }).tap();
      await expect(dialog.getByRole("textbox", { name, exact: true })).toBeFocused();
    }
    await expect(dialog.locator('[id^="undefined-form-item"]')).toHaveCount(0);
  });

  test("listing fields retain the draft on Escape and link spare part errors", async ({ page }) => {
    await page.goto("/post-spare-part-listing");
    await selectCategory(page);
    const dialog = page.getByRole("dialog", { name: "Post Spare Part" });
    const brand = dialog.getByRole("combobox", { name: /Compatible brand/i });
    await brand.tap();
    await expect(page.getByRole("option", { name: "Apple" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(brand).toBeFocused();
    await dialog.getByRole("button", { name: "Post Spare Part" }).tap();
    const type = dialog.getByRole("combobox", { name: "Spare Part Type" });
    await expect(type).toBeFocused();
    await expect(type).toHaveAccessibleDescription(/required/i);
    await expect(dialog.getByRole("textbox", { name: /Price/ })).toHaveAccessibleDescription(/valid price/i);
    await expect(dialog).not.toContainText("received undefined");
  });

  test("listing fields preserve multiple service types with a single brand", async ({ page }) => {
    const options = ["Battery", "Screen"].map((name, index) => ({
      id: reviewListings[index]!.id, categoryId: CATEGORY_ID, name, status: "live",
    }));
    await page.route("**/catalog/categories**", route => route.fulfill({
      json: envelope([{ ...smokeCategory, listingType: ["service"] }]),
    }));
    await page.route("**/catalog/service-types**", route => route.fulfill({ json: envelope(options) }));
    await page.goto("/post-service");
    await selectCategory(page);
    const brand = page.getByRole("combobox", { name: /Compatible brand/i });
    await brand.tap();
    await page.getByRole("option", { name: "Apple" }).tap();
    await expect(brand).toHaveValue("Apple");
    await expect(brand).not.toHaveAttribute("aria-activedescendant", /.+/);
    const trigger = page.getByRole("button", { name: "Service Types" });
    await trigger.tap();
    const search = page.getByRole("combobox", { name: /Select Service Types/ });
    await expect(search).toBeFocused();
    for (const key of ["Home", "Enter", "End", "Enter", "Escape"]) await page.keyboard.press(key);
    await expect(trigger).toBeFocused();
    for (const item of options) await expect(page.getByRole("button", { name: "Remove " + item.name })).toBeVisible();
    await expect(brand).toHaveValue("Apple");
  });

  test("profile GSTIN remains tappable above Save and retains selection on keyboard pan", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/account/profile");
    const gstin = page.getByLabel(/GSTIN Number/i);
    await gstin.tap();
    await expect(gstin).toBeFocused();
    await gstin.fill("27AB");
    await gstin.evaluate((field: HTMLInputElement) => field.setSelectionRange(1, 3));
    await simulateKeyboardPan(page);
    await expect.poll(() => gstin.evaluate(el => el.getBoundingClientRect().bottom <=
      window.visualViewport!.offsetTop + window.visualViewport!.height)).toBe(true);
    await expect(gstin).toBeFocused();
    expect(await gstin.evaluate((el: HTMLInputElement) => [el.selectionStart, el.selectionEnd])).toEqual([1, 3]);
    await gstin.blur();
    await simulateKeyboardPan(page, { height: 812, offsetTop: 0, toolbar: 0 });
    await expect(page.locator("html")).toHaveAttribute("data-keyboard-open", "false");
    await page.getByRole("button", { name: "Save changes" }).tap({ trial: true });
  });

  test("listing fields expose actionable alert errors and an adjustable radius", async ({ page }) => {
    await page.goto("/account/alerts");
    await page.getByRole("button", { name: "Create Alert" }).tap();
    const dialog = page.getByRole("dialog", { name: "Create Smart Alert" });
    const radius = dialog.getByRole("slider", { name: /Location radius/i });
    const initial = await radius.getAttribute("aria-valuenow");
    await radius.press("ArrowRight");
    await expect(radius).not.toHaveAttribute("aria-valuenow", initial!);
    await dialog.getByRole("button", { name: "Create Alert" }).tap();
    await expect(dialog.getByRole("button", { name: smokeCategory.name })).toBeFocused();
    await expect(dialog.getByRole("textbox", { name: /Search Keywords/i })).toHaveAccessibleDescription(/required/i);
    await expect(dialog.getByText("Brand is required.")).toHaveCount(0);
    await dialog.getByRole("button", { name: smokeCategory.name }).tap();
    await dialog.getByRole("button", { name: "Create Alert" }).tap();
    const brand = dialog.getByRole("combobox", { name: /^Brand/ });
    await expect(brand).toBeFocused();
    await expect(brand).toHaveAccessibleDescription(/brand is required/i);
  });

  test("listing fields focus the first invalid business input", async ({ page }) => {
    await page.goto("/business/edit");
    const name = page.getByRole("textbox", { name: /^Business name/i });
    await name.fill("");
    await page.getByRole("button", { name: "Next", exact: true }).tap();
    await expect(name).toBeFocused();
    await expect(name).toHaveAccessibleDescription(/business name/i);
  });
});
