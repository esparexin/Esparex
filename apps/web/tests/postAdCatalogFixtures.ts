import { type Page } from "@playwright/test";
import { envelope, fulfillJson, smokeLocation, smokeUser } from "./fixtures/authenticatedUserSession";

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

export async function installPostAdMutationMocks(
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
