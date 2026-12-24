import { expect, test, type Locator } from "@playwright/test";
import { envelope, seedAuthenticatedUserSession } from "./fixtures/authenticatedUserSession";
import { installUserExperienceFixtures, reviewListings } from "./fixtures/userExperience";
import { selectCategory, smokeCategory, smokePhoto } from "./postAdCatalogFixtures";

test.beforeEach(async ({ page, context }) => {
  await seedAuthenticatedUserSession(context);
  await installUserExperienceFixtures(page);
  await page.route(/\/(?:_next\/image\?.*ui-review|ui-review\/.*\.svg)/, route =>
    route.fulfill({ contentType: smokePhoto.mimeType, body: smokePhoto.buffer }));
});

async function checkCorrection(input: Locator, valid: string) {
  await input.fill("x");
  await expect(input).not.toHaveAttribute("aria-invalid", "true");
  await input.fill("");
  await expect(input).not.toHaveAttribute("aria-invalid", "true");
  await input.blur();
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await input.fill(valid);
  await expect(input).not.toHaveAttribute("aria-invalid", "true");
  await expect(input).toBeFocused();
  await expect(input).toHaveValue(valid);
}

test("profile corrects an invalid name before saving", async ({ page }) => {
  await page.goto("/account/profile");
  await checkCorrection(page.getByLabel("Full name"), "Demo Seller");
});

test("business corrects an invalid name before Next", async ({ page }) => {
  await page.goto("/business/edit");
  await checkCorrection(page.getByRole("textbox", { name: /^Business name/i }), "Mobile Service Centre");
});

test("edit ad waits until blur and preserves the price", async ({ page }) => {
  const listing = reviewListings[0]!;
  await page.goto(`/edit-ad/${listing.id}`);
  await expect(page.getByLabel("Set your price")).toHaveValue(String(listing.price));
  await checkCorrection(page.locator('input[name="title"]'), "Phone with original charger");
  await expect(page.getByLabel("Set your price")).toHaveValue(String(listing.price));
});

for (const route of ["/post-service", "/post-spare-part-listing"]) {
  test(`${route} corrects description without another blur`, async ({ page }) => {
    if (route === "/post-service") {
      await page.route("**/catalog/categories**", route => route.fulfill({
        json: envelope([{ ...smokeCategory, listingType: ["service"] }]),
      }));
    }
    await page.goto(route);
    await selectCategory(page);
    await checkCorrection(page.locator('textarea[name="description"]'), "Phone screen replacement with installation and local pickup.");
  });
}

test("Smart Alert keywords stay invalid until corrected", async ({ page }) => {
  await page.goto("/account/alerts");
  await page.getByRole("button", { name: "Create Alert" }).click();
  const keywords = page.locator("#alert-keywords");
  await checkCorrection(keywords, "Samsung television");
  await keywords.fill("  ");
  await expect(keywords).toHaveAccessibleDescription(/required/i);
  await keywords.fill("Samsung phone");
  await expect(keywords).not.toHaveAttribute("aria-invalid", "true");
});
