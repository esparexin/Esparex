import { expect, type Page, type TestInfo, type Locator } from "@playwright/test";
import { installAuthenticatedUserApiMocks, seedAuthenticatedUserSession, envelope, fulfillJson, smokeLocation, smokeUser } from "./fixtures/authenticatedUserSession";

export const CATEGORY_ID = "64b000000000000000000001";

export const BRAND_ID = "64b000000000000000000002";

export const MODEL_ID = "64b000000000000000000003";

const SPARE_PART_ID = "64b000000000000000000004";

const CREATED_LISTING_ID = "64b000000000000000000005";

export const smokeCategory = {
  id: CATEGORY_ID,
  _id: CATEGORY_ID,
  name: "Smartphones",
  slug: "smartphones",
  icon: "smartphone",
  listingType: ["ad", "spare_part"],
  hasScreenSizes: false,
  status: "live",
};

const smokeBrand = {
  id: BRAND_ID,
  _id: BRAND_ID,
  name: "Apple",
  slug: "apple",
  categoryIds: [CATEGORY_ID],
  status: "live",
};

const smokeModel = {
  id: MODEL_ID,
  _id: MODEL_ID,
  name: "iPhone 14",
  brandId: BRAND_ID,
  categoryId: CATEGORY_ID,
  status: "live",
};

const smokeSparePart = {
  id: SPARE_PART_ID,
  _id: SPARE_PART_ID,
  name: "Battery",
  slug: "battery",
  categories: [CATEGORY_ID],
  categoryIds: [CATEGORY_ID],
  status: "live",
};

export async function installPostAdCatalogMocks(page: Page) {
  await page.route("**/**/api/v1/catalog/categories/*/schema**", (route) =>
    fulfillJson(route, envelope({
      categoryId: CATEGORY_ID,
      categoryName: smokeCategory.name,
      filters: [],
    }))
  );

  await page.route("**/**/api/v1/catalog/categories**", (route) =>
    fulfillJson(route, envelope([smokeCategory]))
  );

  await page.route("**/**/api/v1/catalog/brands**", (route) =>
    fulfillJson(route, envelope([smokeBrand]))
  );

  await page.route("**/**/api/v1/catalog/models**", (route) =>
    fulfillJson(route, envelope([smokeModel]))
  );

  await page.route("**/**/api/v1/catalog/spare-parts**", (route) =>
    fulfillJson(route, envelope([smokeSparePart]))
  );

  await page.route("**/**/api/v1/locations/log-event**", (route) =>
    fulfillJson(route, { success: true })
  );
}

async function installPostAdMutationMocks(
  page: Page,
  captures: {
    listings: Record<string, unknown>[];
  }
) {

  await page.route(/\/api\/upload\/ad-image\/?$/, (route) =>
    fulfillJson(route, {
      success: true,
      url: "https://esparex.example.test/uploads/post-ad-smoke.png",
    })
  );

  await page.route(/\/api\/v1\/listings\/?$/, async (route) => {
    if (route.request().method() !== "POST") {
      await route.fallback();
      return;
    }

    const payload = JSON.parse(route.request().postData() || "{}") as Record<string, unknown>;
    captures.listings.push(payload);

    await fulfillJson(route, envelope({
      _id: CREATED_LISTING_ID,
      id: CREATED_LISTING_ID,
      sellerId: smokeUser.id,
      categoryId: CATEGORY_ID,
      categoryName: smokeCategory.name,
      brandId: BRAND_ID,
      brandName: smokeBrand.name,
      modelId: MODEL_ID,
      modelName: smokeModel.name,
      title: payload.title || "iPhone 14 Pro Max with display issue",
      description: payload.description || "Smoke test listing description with enough detail.",
      price: Number(payload.price || 50000),
      status: "pending",
      listingType: "ad",
      images: ["https://esparex.example.test/uploads/post-ad-smoke.png"],
      location: payload.location || {
        city: smokeLocation.city,
        state: smokeLocation.state,
        display: smokeLocation.display,
        locationId: smokeLocation.locationId,
        coordinates: smokeLocation.coordinates,
      },
      spareParts: [SPARE_PART_ID],
      deviceCondition: "power_on",
      views: 0,
      createdAt: "2024-01-01T00:00:00.000Z",
      updatedAt: "2024-01-01T00:00:00.000Z",
    }));
  });
}

export async function installPostAdSmokeMocks(page: Page, captures = { listings: [] as Record<string, unknown>[] }) {
  await seedAuthenticatedUserSession(page.context());
  await installAuthenticatedUserApiMocks(page);
  await installPostAdCatalogMocks(page);
  await installPostAdMutationMocks(page, captures);
  return captures;
}
export async function openPostAd(page: Page) {
  await page.goto("/post-ad", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Post Ad" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("button", { name: smokeCategory.name, pressed: false })).toBeVisible();
}
export async function selectCategory(page: Page) {
  await page.getByRole("button", { name: smokeCategory.name, pressed: false }).click();
}
async function selectApprovedBrandAndModel(page: Page) {
  await page.getByRole("combobox", { name: /^Brand$/i }).click();
  await page.getByPlaceholder(/Search or select brand/i).last().fill("Apple");
  await page.getByRole("option", { name: "Apple" }).click();
  await expect(page.getByRole("combobox", { name: /^Brand$/i })).toHaveValue("Apple");
  await page.getByRole("combobox", { name: /^Model$/i }).click();
  await page.getByPlaceholder(/Search model/i).last().fill("iPhone");
  await page.getByRole("option", { name: "iPhone 14" }).click();
  await expect(page.getByRole("combobox", { name: /^Model$/i })).toHaveValue("iPhone 14");
}
export async function completeIdentitySteps(page: Page) {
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

export async function attachSmokeScreenshot(page: Page, testInfo: TestInfo, name: string) {
  await page.screenshot({
    path: testInfo.outputPath(`${name}.png`),
    fullPage: true,
  });
}

export const smokePhoto = {
  name: "post-ad-smoke.png", mimeType: "image/png",
  buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=", "base64"),
};

export async function preparePhotoPair(page: Page) {
  await installPostAdSmokeMocks(page);
  await openPostAd(page);
  await completeIdentitySteps(page);
  const other = { ...smokePhoto, name: "other.png", buffer: await page.locator("footer:visible").last().screenshot() };
  await page.locator('input[type="file"][multiple]').first().setInputFiles([smokePhoto, smokePhoto, other]);
  const second = page.getByAltText("Photo 2", { exact: true });
  await expect(second).toBeVisible();
  await expect(page.getByAltText("Photo 3", { exact: true })).toHaveCount(0);
  return second;
}

export async function checkPhotoTargets(cover: Locator, remove: Locator) {
  await cover.scrollIntoViewIfNeeded();
  for (const action of [remove, cover]) {
    await expect(action).toBeInViewport({ ratio: 1 });
    const box = await action.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }
  const top = await remove.boundingBox();
  const bottom = await cover.boundingBox();
  expect(top!.y + top!.height).toBeLessThanOrEqual(bottom!.y);
}
