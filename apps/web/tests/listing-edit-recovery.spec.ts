import { createRequire } from "node:module";
import { expect, test } from "@playwright/test";
import { envelope, fulfillJson, seedAuthenticatedUserSession, simulateKeyboardPan } from "./fixtures/authenticatedUserSession";
import { installUserExperienceFixtures, reviewListings } from "./fixtures/userExperience";
import { mockListing } from "./editListingFixtures";
import { CATEGORY_ID, MODEL_ID, smokeCategory, smokePhoto } from "./postAdCatalogFixtures";

const { SPARE_PART_LIMITS, TEXT_LIMITS } = createRequire(import.meta.url)("@esparex/contracts") as typeof import("@esparex/contracts");

for (const listing of reviewListings) {
    test(`edit ${listing.listingType} blocks an incomplete form and recovers saved fields on retry`, async ({ page }, testInfo) => {
        await seedAuthenticatedUserSession(page.context());
        await installUserExperienceFixtures(page);
        await page.route(url => mockListing.images.includes(url.searchParams.get("url") ?? url.href), route => route.fulfill({
            contentType: smokePhoto.mimeType, body: smokePhoto.buffer,
        }));
        const type = listing.listingType;
        const service = type === "service";
        const saved = { ...listing, images: mockListing.images, ...(service ? { serviceTypeIds: [MODEL_ID] } : type === "spare_part" ? { sparePartId: MODEL_ID } : {}) };
        const item = { id: MODEL_ID, name: "Battery", categoryId: CATEGORY_ID, status: "live" };
        await page.route("**/catalog/categories**", route => fulfillJson(route, envelope([{ ...smokeCategory, listingType: [type] }])));
        await page.route(`**/catalog/${service ? "service-types" : "spare-parts"}**`, route => fulfillJson(route, envelope([item])));
        let offline = true;
        await page.route(`**/listings/${listing.id}`, route => offline
            ? route.fulfill({ status: 503, json: { success: false, message: "Unavailable" } })
            : fulfillJson(route, envelope(saved)));
        await page.goto(`/edit-${type.replace("_", "-")}/${listing.id}`);
        const retry = page.getByRole("button", { name: "Retry", exact: true });
        await expect(retry).toBeVisible({ timeout: 15000 });
        const bounds = await retry.boundingBox();
        expect(bounds?.height).toBeGreaterThanOrEqual(44);
        expect(bounds?.width).toBeGreaterThanOrEqual(44);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        await expect(page.getByRole("button", { name: "Save Changes" })).toHaveCount(0);
        await expect(page.getByRole("button", { name: /add product photos/i })).toHaveCount(0);
        await testInfo.attach("load-error", { body: await page.screenshot(), contentType: "image/png" });
        offline = false;
        await retry.click();
        const title = page.locator('input[name="title"]');
        await expect(title).toHaveValue(saved.title);
        await expect(page.locator('textarea[name="description"]')).toHaveValue(saved.description);
        await expect(page.locator('input[name="price"]')).toHaveValue(String(saved.price));
        await expect(page.getByRole("button", { name: /remove photo/i })).toHaveCount(saved.images.length);
        for (const [index, image] of saved.images.entries()) {
            const photo = page.getByRole("img", { name: "Photo " + (index + 1), exact: true });
            await photo.scrollIntoViewIfNeeded();
            expect(await photo.evaluate(async node => {
                if (!(node instanceof HTMLImageElement)) return null;
                await node.decode();
                const url = new URL(node.currentSrc);
                return url.searchParams.get("url") ?? url.href;
            })).toBe(image);
        }
        if (type !== "ad") {
            await expect(page.getByText(/category locked|locked for active listings|^fixed$/i)).toHaveCount(0);
            await expect(page.getByRole("button", { name: smokeCategory.name, pressed: true })).toBeDisabled();
            await expect(page.getByRole("combobox", { name: /compatible brand/i })).toBeDisabled();
            const typeControl = page.getByRole(service ? "button" : "combobox", { name: service ? /service types/i : /spare part type/i });
            await expect(typeControl).toBeDisabled();
            await expect(typeControl).toHaveText(item.name);
            const location = page.getByLabel("Listing Location");
            await expect(location).not.toBeEditable();
            await expect(location).toHaveValue(/\S/);
            const limit = service ? TEXT_LIMITS.TITLE_EXTENDED.MAX : SPARE_PART_LIMITS.TITLE.MAX;
            await expect(title).toHaveAttribute("maxlength", String(limit));
            await expect(page.locator('textarea[name="description"]')).toHaveAttribute(
                "maxlength", String(TEXT_LIMITS.DESCRIPTION_EXTENDED.MAX)
            );
        }
        await title.focus();
        await simulateKeyboardPan(page);
        await expect(title).toBeFocused();
        await expect(title).toHaveValue(saved.title);
        await expect(title).toHaveAccessibleName(/title/i);
        await expect(title).toHaveAttribute("aria-required", "true");
        expect(await title.evaluate(input => (input.getAttribute("aria-describedby") || "").split(" ")
            .filter(id => id && !document.getElementById(id)))).toEqual([]);
    });
}
