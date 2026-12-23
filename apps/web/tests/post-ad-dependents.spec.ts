import { mockListing } from "./editListingFixtures";
import { installUserExperienceFixtures, reviewListings } from "./fixtures/userExperience";
import { expect, test } from "@playwright/test";
import { envelope, fulfillJson, seedAuthenticatedUserSession, sheetMeetsKeyboard, simulateKeyboardPan } from "./fixtures/authenticatedUserSession";
import { BRAND_ID, CATEGORY_ID, MODEL_ID, selectCategory, completeIdentitySteps, installPostAdSmokeMocks, openPostAd, smokePhoto, smokeCategory } from "./postAdCatalogFixtures";

test("Back, repeat selection and cancel keep the draft until category change is confirmed", async ({ page }) => {
    await installPostAdSmokeMocks(page);
    const id = "64b000000000000000000009";
    const other = { ...smokeCategory, name: "Tablets", slug: "tablets", id, _id: id };
    await page.route(/\/api\/v1\/catalog\/categories(?:\?.*)?$/, route => fulfillJson(route, envelope([smokeCategory, other])));
    await openPostAd(page);
    await completeIdentitySteps(page);
    const title = page.locator('input[name="title"]');
    await title.fill("Phone with damaged display");
    await page.getByRole("button", { name: /Back/ }).click();
    await page.getByRole("button", { name: smokeCategory.name, pressed: true }).click();
    const brand = page.getByRole("combobox", { name: /^Brand$/i });
    await expect(brand).toHaveValue("Apple");
    const tablets = page.getByRole("button", { name: other.name });
    await tablets.click();
    const dialog = page.getByRole("alertdialog");
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(brand).toHaveValue("Apple");
    await expect(page.getByRole("button", { name: "Remove Battery" })).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(title).toHaveValue("Phone with damaged display");
    await page.getByRole("button", { name: /Back/ }).click();
    await tablets.click();
    await dialog.getByRole("button", { name: "Change category" }).click();
    await expect(brand).toHaveValue("");
    await expect(page.getByRole("button", { name: "Remove Battery" })).toHaveCount(0);
});

test("a hidden required specification does not block Continue", async ({ page }) => {
    await installPostAdSmokeMocks(page);
    await page.route("**/api/v1/catalog/categories/*/schema**", route => fulfillJson(route, envelope({
        categoryId: CATEGORY_ID,
        categoryName: smokeCategory.name,
        filters: [{ id: "extra", name: "Additional details", type: "text", dependsOn: "extended", isRequired: true }],
    })));
    await openPostAd(page);
    await completeIdentitySteps(page);
});

test("model search keeps its keyboard position and restores all models on clear and reopen", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await installPostAdSmokeMocks(page);
    const models = [
        { id: MODEL_ID, name: "iPhone 14", brandId: BRAND_ID, categoryId: CATEGORY_ID },
        { id: "64b000000000000000000008", name: "iPhone 15", brandId: BRAND_ID, categoryId: CATEGORY_ID },
    ];
    await page.route("**/api/v1/catalog/models**", route => {
        const search = new URL(route.request().url()).searchParams.get("search") ?? "";
        return fulfillJson(route, envelope(models.filter(item => item.name.includes(search))));
    });
    await openPostAd(page);
    await selectCategory(page);
    await page.getByRole("combobox", { name: "Brand", exact: true }).click();
    await page.getByRole("option", { name: "Apple" }).click();
    const model = page.getByRole("combobox", { name: "Model", exact: true });
    await model.click();
    const picker = page.getByRole("dialog", { name: "Select a Model" });
    const input = picker.getByRole("combobox");
    const options = picker.getByRole("option");
    const list = picker.getByRole("listbox");
    await expect(list).toHaveAttribute("id", /.+/);
    await expect(input).toHaveAttribute("aria-controls", await list.getAttribute("id") ?? "");
    await expect(options).toHaveCount(2);
    await simulateKeyboardPan(page);
    await expect.poll(() => picker.evaluate(sheetMeetsKeyboard)).toBe(true);
    const height = await picker.evaluate(el => el.clientHeight);
    await input.fill("14");
    await expect(options).toHaveText(["iPhone 14"]);
    await expect(picker.getByRole("button", { name: /as custom model/ })).toHaveCSS("height", "44px");
    await input.fill("iPhone 14");
    await expect(options).toHaveText(["iPhone 14"]);
    await expect(picker.getByRole("button", { name: /as custom model/ })).toHaveCount(0);
    expect(await picker.evaluate(el => el.clientHeight)).toBe(height);
    await input.clear();
    await expect(options).toHaveCount(2);
    await input.fill("16");
    await expect(picker.getByRole("status")).toHaveText("No matching models found");
    expect(await picker.evaluate(el => el.clientHeight)).toBe(height);
    await input.press("Escape");
    await expect(model).toBeFocused();
    await model.click();
    await expect(options).toHaveCount(2);
});

test.describe("Post Ad touch controls", () => {
    test.use({ hasTouch: true, viewport: { width: 375, height: 812 } });

    test("specifications and device condition remain tappable in the posting dialog", async ({ page }) => {
        await installPostAdSmokeMocks(page);
        await page.route("**/api/v1/catalog/categories/*/schema**", route => fulfillJson(route, envelope({
            categoryId: CATEGORY_ID,
            categoryName: smokeCategory.name,
            filters: [{
                id: "storage", name: "Storage", type: "select",
                options: [{ label: "128 GB", value: "128" }, { label: "256 GB", value: "256" }],
            }],
        })));
        await openPostAd(page);
        await selectCategory(page);
        const power = page.getByRole("radio", { name: "Power On" });
        expect((await power.boundingBox())?.height).toBeGreaterThanOrEqual(44);
        await power.tap();
        await page.getByText("Select storage").tap();
        const storage = page.getByRole("option", { name: "256 GB" });
        await expect(storage).toBeVisible();
        await expect(storage).toHaveCSS("min-height", "44px");
        await storage.tap();
        await expect(page.getByRole("combobox").filter({ hasText: "256 GB" })).toBeVisible();
        await expect(power).toBeChecked();
    });
});

test("brand loading leaves room for the indicator and opens the associated list", async ({ page }) => {
    await installPostAdSmokeMocks(page);
    let release!: () => void;
    const pending = new Promise<void>(resolve => { release = resolve; });
    await page.route("**/api/v1/catalog/brands**", async route => {
        await pending;
        await route.fallback();
    });
    await openPostAd(page);
    await selectCategory(page);
    const trigger = page.getByRole("combobox", { name: "Brand", exact: true });
    try {
        await expect(trigger).toHaveAttribute("placeholder", /Loading/);
        const clearance = await trigger.evaluate(input => {
            const indicator = input.previousElementSibling;
            if (!indicator?.querySelector("svg")) throw new Error("Missing loading indicator");
            const textEnd = input.getBoundingClientRect().right - parseFloat(getComputedStyle(input).paddingRight);
            return indicator.getBoundingClientRect().left - textEnd;
        });
        expect(clearance).toBeGreaterThanOrEqual(0);
    } finally {
        release();
    }
    await expect(trigger).toHaveAttribute("placeholder", /Search or select brand/i);
    await trigger.click();
    const list = page.getByRole("listbox", { name: "Select a Brand" });
    await expect(list).toHaveAttribute("id", /.+/);
    await expect(page.getByRole("combobox", { expanded: true })).toHaveAttribute("aria-controls", await list.getAttribute("id") ?? "");
});

for (const path of ["/post-ad", "/post-service", "/post-spare-part-listing"]) {
    test(`brand retry preserves the selected category and draft on ${path}`, async ({ page }) => {
        await seedAuthenticatedUserSession(page.context());
        await installUserExperienceFixtures(page);
        await page.route("**/catalog/categories**", route => fulfillJson(route, envelope([
            { ...smokeCategory, listingType: ["ad", "service", "spare_part"] },
        ])));
        let recovered = false;
        await page.route("**/catalog/brands**", route => recovered
            ? route.fallback()
            : fulfillJson(route, { success: false, message: "Catalog unavailable" }, 400));
        await page.goto(path);
        await selectCategory(page);
        const title = page.locator('input[name="title"]');
        await page.getByRole("button", { name: "Got it" }).click();
        if (path !== "/post-ad") await title.fill("Battery replacement");
        const retry = page.getByRole("button", { name: "Try Again", exact: true });
        await expect(retry).toBeEnabled();
        recovered = true;
        await retry.click();
        const brand = page.getByRole("combobox", { name: /^(Compatible )?brand/i });
        await brand.click();
        await page.getByRole("option", { name: "Apple" }).click();
        await expect(brand).toHaveValue("Apple");
        if (path !== "/post-ad") await expect(title).toHaveValue("Battery replacement");
    });
}

for (const type of ["service", "spare_part"]) {
    test(`editing a ${type} preserves locked identity and stored photos`, async ({ page }) => {
        await seedAuthenticatedUserSession(page.context());
        await installUserExperienceFixtures(page);
        const listing = reviewListings.find(item => item.listingType === type)!;
        const service = type === "service";
        const item = { id: MODEL_ID, name: "Battery", categoryId: CATEGORY_ID, status: "live" };
        const saved = {
            ...listing, description: "Tested replacement battery with installation and warranty.",
            images: mockListing.images,
            ...(service ? { serviceTypeIds: [item.id] } : { sparePartId: item.id }),
        };
        for (const image of saved.images) {
            await page.route(image, route => route.fulfill({ contentType: smokePhoto.mimeType, body: smokePhoto.buffer }));
        }
        await page.route("**/catalog/categories**", route => fulfillJson(route, envelope([{ ...smokeCategory, listingType: [type] }])));
        await page.route(`**/catalog/${service ? "service-types" : "spare-parts"}**`, route => fulfillJson(route, envelope([item])));
        await page.route(`**/listings/${listing.id}`, route => fulfillJson(route, envelope(saved)));
        const patches: Record<string, unknown>[] = [];
        await page.route(`**/listings/${listing.id}/edit`, route => {
            patches.push(route.request().postDataJSON());
            return fulfillJson(route, envelope({ ...saved, price: 1500 }));
        });
        await page.goto(`/edit-${service ? "service" : "spare-part"}/${listing.id}`);
        const brand = page.getByRole("combobox", { name: /Compatible brand/i });
        await expect(brand).toBeDisabled();
        await expect(brand).toHaveValue("Apple");
        await expect(page.locator('input[name="title"]')).toHaveValue(saved.title);
        const price = page.locator('input[name="price"]');
        await expect(price).toHaveValue(String(saved.price));
        await price.fill("1500");
        await page.getByRole("button", { name: "Save Changes" }).click();
        await expect.poll(() => patches.length).toBe(1);
        expect(patches[0]).toEqual({
            title: saved.title, description: saved.description, price: 1500, images: saved.images,
            ...(service ? { serviceTypeIds: [item.id] } : {}),
        });
    });
}
