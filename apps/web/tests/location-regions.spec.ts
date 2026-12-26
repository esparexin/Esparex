import { expect, test } from "@playwright/test";
import { API_ROUTES } from "./fixtures/userExperience";
import {
    SMOKE_FRONTEND_BASE_URL, envelope, fulfillJson, installAuthenticatedUserApiMocks, seedAuthenticatedUserSession,
    simulateKeyboardPan, smokeLocation, expectKeyboardCoverage,
} from "./fixtures/authenticatedUserSession";

const region = (name: string, level: string, index: number) => {
    const id = index.toString(16).padStart(24, "0");
    return { ...smokeLocation, name, level, id, locationId: id, display: name,
        city: name, state: "Andhra Pradesh", isActive: true, isPopular: false };
};
const state = region("Andhra Pradesh", "state", 1);
const district = region("Guntur", "district", 2);
const city = region("Macherla", "city", 3);
const area = region("Old Guntur", "area", 4);
const url = (path: string) => `**/api/v1/${path}**`;

test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await seedAuthenticatedUserSession(page.context());
    await installAuthenticatedUserApiMocks(page);
    await page.route(url(API_ROUTES.USER.LOCATIONS_STATES), route => fulfillJson(route, envelope([state])));
    await page.route(url(API_ROUTES.USER.LOCATIONS_NEARBY), route => fulfillJson(route, envelope([city, area])));
    await page.goto(SMOKE_FRONTEND_BASE_URL);
    await page.getByRole("button", { name: /^Current location:/ }).click();
});

test("empty search, clear and cancel keep the committed location and restore browse controls", async ({ page }) => {
    const sheet = page.getByRole("dialog", { name: "Select Location" });
    const input = sheet.getByRole("combobox");
    const gps = sheet.getByRole("button", { name: "Use Current Location" });
    const regions = sheet.getByRole("region", { name: "Choose region" });
    await expect(input).not.toBeFocused();
    await expect(sheet).toHaveCSS("height", "812px");
    await expect(gps).toBeVisible();
    await expect(regions).toBeVisible();
    await input.click();
    await simulateKeyboardPan(page);
    await expectKeyboardCoverage(sheet);
    await expect(gps).toBeHidden();
    await expect(regions).toBeHidden();
    await expect(sheet.getByRole("group")).toHaveCount(0);
    await expect(sheet.getByRole("option")).toHaveText([city.name, area.name]);
    await input.fill("g");
    await sheet.getByRole("button", { name: "Clear search" }).click();
    await expect(input).toBeFocused();
    await expect(gps).toBeHidden();
    await sheet.getByRole("button", { name: "Cancel" }).click();
    await expect(input).not.toBeFocused();
    await expect(gps).toBeVisible();
    await expect(regions).toBeVisible();
    await sheet.getByRole("button", { name: "Close location selector" }).click();
    await expect(page.getByRole("button", { name: /^Current location:/ })).toHaveAccessibleName(/Hyderabad/);
});

test("region browsing retries and pages direct children, then selects an area and returns to All India", async ({ page }) => {
    const button = (name: string) => page.getByRole("button", { name: new RegExp(`^${name}$`, "i") });
    const regions = url(API_ROUTES.USER.LOCATIONS_REGIONS);
    await page.route(regions, route => {
        const params = new URL(route.request().url()).searchParams;
        const id = params.get("parentId");
        const first = params.get("page") === "1";
        const items = id === state.id ? [district] : first ? [city] : [area];
        return fulfillJson(route, envelope({ items, hasMore: id === district.id && first }));
    });
    await page.route(regions, route => fulfillJson(route, { success: false }, 400), { times: 1 });
    await button(state.name).click();
    await page.getByRole("alert").getByRole("button", { name: "Try again" }).click();
    await button("Guntur District").click();
    await button("Macherla City").click();
    await button("Back to regions").click();
    await button("Next").click();
    await button("Old Guntur Area").click();
    await page.getByRole("button", { name: /Current location: Old Guntur/ }).click();
    await button("All India").click();
    await expect(page.getByRole("button", { name: /Current location: All India/ })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.cookie)).not.toContain("esparex_loc=");
    await page.getByRole("button", { name: /Current location: All India/ }).click();
    await expect(page.getByRole("group", { name: "Recent Locations" })).toContainText(area.name);
});

test("empty search can select a state when there is no recent or nearby choice", async ({ page }) => {
    await page.getByRole("button", { name: "All India" }).click();
    await page.getByRole("button", { name: /Current location: All India/ }).click();
    const sheet = page.getByRole("dialog", { name: "Select Location" });
    await sheet.getByRole("combobox").click();
    await expect(sheet.getByRole("option")).toHaveText(state.name);
    await sheet.getByRole("combobox").press("ArrowDown");
    await sheet.getByRole("combobox").press("Enter");
    await expect(page.getByRole("button", { name: /Current location: Andhra Pradesh/ })).toBeVisible();
});
