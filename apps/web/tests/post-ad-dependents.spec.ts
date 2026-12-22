import { expect, test } from "@playwright/test";
import { envelope, fulfillJson } from "./fixtures/authenticatedUserSession";
import { CATEGORY_ID, completeIdentitySteps, installPostAdSmokeMocks, openPostAd, smokeCategory } from "./postAdCatalogFixtures";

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
