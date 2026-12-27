import { test, expect, type Page } from "@playwright/test";
import { API_ROUTES, installPublicPageMocks, reviewResponse } from "./fixtures/userExperience";
import { rotateWithKeyboard, simulateKeyboardPan, expectKeyboardCoverage, fulfillJson, installAuthenticatedUserApiMocks, smokeLocation, seedAuthenticatedUserSession } from "./fixtures/authenticatedUserSession";

const searchUrl = `**/api/v1/${API_ROUTES.USER.LOCATIONS}?*`;
const nearbyUrl = `**/api/v1/${API_ROUTES.USER.LOCATIONS_NEARBY}`;
const gpsButton = (page: Page, mobile: boolean) =>
    page.getByRole("button", { name: mobile ? /Use Current Location/ : "Detect current location using GPS" });
const city = { ...smokeLocation, level: "city", isActive: true, isPopular: false };
async function openLocation(page: Page, touch = false) {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedAuthenticatedUserSession(page.context());
    await installAuthenticatedUserApiMocks(page);
    await page.route(searchUrl, route => fulfillJson(route, reviewResponse(route.request().url())));
    await page.route(nearbyUrl, route => fulfillJson(route, { success: true, data: [] }));
    await page.goto("/");
    const trigger = page.getByRole("button", { name: /^Current location:/ });
    await expect(trigger).toHaveAccessibleName(new RegExp(smokeLocation.city));
    await (touch ? trigger.click() : trigger.press("Enter"));
    return { trigger, sheet: page.getByRole("dialog", { name: "Select Location" }) };
}

test.describe("Location Subsystem Real Browser Verification", () => {
    test("desktop keeps API order and applies the keyboard selection to the feed", async ({ page, isMobile }) => {
        await seedAuthenticatedUserSession(page.context());
        await installAuthenticatedUserApiMocks(page);
        const district = {
            ...city, id: "64b0000000000000000000bc", locationId: "64b0000000000000000000bc",
            level: "district", display: "Hyderabad District, Telangana",
        };
        await page.route(searchUrl, route => fulfillJson(route, { success: true, data: [district, smokeLocation] }));
        await page.route(nearbyUrl, route => fulfillJson(route, { success: true, data: [city, district, district] }));
        await page.goto("/");
        const trigger = page.getByRole("button", { name: /^Current location:/ });
        if (isMobile) await expect(trigger).toHaveAccessibleName(new RegExp(smokeLocation.city));
        if (isMobile) await trigger.click();
        const input = page.getByRole("combobox", { name: isMobile ? "Search city, area or district" : "Location search and selection" });
        if (!isMobile) {
            await expect(input).toHaveValue(new RegExp(smokeLocation.city));
            await input.click();
        }
        await expect(page.getByRole("group", { name: "Nearby Locations" }).getByRole("option")).toHaveText([district.display]);
        const gps = gpsButton(page, isMobile);
        await expect(gps).toBeVisible();
        await input.fill("Hyd");
        await expect(gps).toBeHidden();
        const options = page.getByRole("option");
        await expect(options).toHaveText([district.display, smokeLocation.display]);
        await expect(options.first().locator("strong")).toHaveText("Hyd");
        await page.getByRole("button", { name: "Clear search" }).click();
        if (isMobile) await expect(gps).toBeHidden();
        else await expect(gps).toBeVisible();
        await expect(input).toBeFocused();
        await input.fill("Hyd");
        await expect(options.last()).toHaveAttribute("aria-selected", "true");
        await input.press("ArrowDown");
        await expect(input).toHaveAttribute("aria-activedescendant", "location-option-0");
        const refresh = page.waitForRequest(request => {
            const url = new URL(request.url());
            return url.pathname.endsWith("/listings/home") && url.searchParams.get("locationId") === district.id;
        });
        await input.press("Enter");
        if (isMobile) await expect(input).toBeHidden();
        else await expect(input).toHaveAttribute("aria-expanded", "false");
        await refresh;
        await expect.poll(() => page.evaluate(() => localStorage.getItem("esparex_location"))).toContain(district.id);
    });
    test("typing hides stale rows and a failed search can be retried without changing the selection", async ({ page }) => {
        const { trigger, sheet } = await openLocation(page);
        const input = sheet.getByRole("combobox");
        const gps = sheet.getByRole("button", { name: "Use Current Location" });
        await input.fill("Hyd");
        await expect(gps).toBeHidden();
        await expect(sheet.getByRole("option")).toHaveText(smokeLocation.display);
        await page.route(searchUrl, route => fulfillJson(route, { success: false, error: "Search failed" }, 400), { times: 1 });
        await input.fill(smokeLocation.city);
        expect(await sheet.getByRole("option").count()).toBe(0);
        await sheet.getByRole("button", { name: "Try Again" }).click();
        await expect(sheet.getByRole("option")).toHaveText(smokeLocation.display);
        await sheet.getByRole("button", { name: "Clear search" }).click();
        await expect(gps).toBeHidden();
        await expect(input).toHaveValue("");
        await input.press("Escape");
        await expect(trigger).toHaveAccessibleName(new RegExp(smokeLocation.city));
    });
    test("one-tap GPS updates the desktop location through reverse geocoding", async ({ page, isMobile }) => {
        await seedAuthenticatedUserSession(page.context());
        await installAuthenticatedUserApiMocks(page);
        await page.addInitScript(([longitude, latitude]) => {
            Object.defineProperty(navigator, "geolocation", { value: {
                getCurrentPosition(resolve: (position: { coords: { latitude: number; longitude: number } }) => void) {
                    resolve({ coords: { latitude, longitude } });
                },
            } });
        }, smokeLocation.coordinates.coordinates);
        await page.route(`**/api/v1/${API_ROUTES.USER.LOCATIONS_GEOCODE}?*`, route =>
            fulfillJson(route, { success: true, data: smokeLocation }));
        await page.goto("/");
        if (isMobile) await page.getByRole("button", { name: /^Current location:/ }).click();
        await gpsButton(page, isMobile).click();
        await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("esparex_location") || "{}").source)).toBe("auto");
    });
    test("six visible choices remain reachable with the mobile keyboard open", async ({ page }) => {
        const { sheet } = await openLocation(page);
        const input = sheet.getByRole("combobox");
        const choices = Array.from({ length: 8 }, (_, index) => {
            const id = (index + 1).toString(16).padStart(24, "0");
            return { ...smokeLocation, id, locationId: id, display: `${smokeLocation.city}, District ${index + 1}, ${smokeLocation.state}` };
        });
        await page.route(searchUrl, route => fulfillJson(route, { success: true, data: choices }));
        await simulateKeyboardPan(page);
        await input.fill("Hyd");
        const options = sheet.getByRole("option");
        await expect(options).toHaveText(choices.slice(0, 6).map(choice => choice.display));
        await expect(sheet.getByRole("button", { name: "Use Current Location" })).toBeHidden();
        await input.press("End");
        await expect(input).toHaveAttribute("aria-activedescendant", "location-option-5");
        await expect(options.last()).toBeInViewport();
        await input.press("Enter");
        await expect(sheet).toHaveCount(0);
    });
    test("mobile header editing holds the page until the keyboard closes", async ({ page, browserName }) => {
        await page.setViewportSize({ width: 375, height: 812 });
        await installPublicPageMocks(page);
        await page.goto("/");
        const search = page.locator("#header-mobile-search");
        await search.focus();
        await simulateKeyboardPan(page);
        const root = page.locator("html");
        await expect(root).toHaveAttribute("data-keyboard-open", "true");
        await expect(root).toHaveCSS("overflow-y", "hidden");
        const before = await page.evaluate(() => scrollY);
        if (browserName !== "webkit") {
            await page.mouse.move(150, 300);
            await page.mouse.wheel(0, 300);
            await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        }
        expect(await page.evaluate(() => scrollY)).toBe(before);
        await simulateKeyboardPan(page, { height: 812, offsetTop: 0, toolbar: 0 });
        await expect(root).not.toHaveCSS("overflow-y", "hidden");
        await search.press("Escape");
        await expect(search).not.toBeFocused();
    });
    test("location search stays visible when the mobile keyboard pans the viewport", async ({ page }) => {
        const { trigger, sheet } = await openLocation(page);
        const input = sheet.getByRole("combobox");
        await input.click();
        await expect(input).toBeFocused();
        await expect(sheet).toHaveCSS("animation-name", "none");
        expect(await input.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
        await expect(sheet.getByRole("button", { name: /^Close/ })).toHaveCount(1);
        const before = await page.evaluate(() => window.scrollY);
        await simulateKeyboardPan(page);
        await expectKeyboardCoverage(sheet);
        await input.fill(smokeLocation.city);
        await expect(sheet.getByRole("option").first()).toBeVisible();
        await input.press("ArrowDown");
        await expect(input).toHaveAttribute("aria-activedescendant", "location-option-0");
        await expect(input).toBeFocused();
        expect(await page.evaluate(() => window.scrollY)).toBe(before);
        await input.press("Escape");
        await expect(sheet).toHaveCount(0);
        await expect(trigger).toBeFocused();
    });
    test("rotating a location sheet retains the query, result and keyboard state", async ({ page }) => {
        const { trigger, sheet } = await openLocation(page, true);
        const input = sheet.getByRole("combobox", { name: "Search city, area or district" });
        await input.fill(smokeLocation.city);
        const result = sheet.getByRole("option").first();
        await expect(result).toBeVisible();
        await rotateWithKeyboard(page);
        await expectKeyboardCoverage(sheet);
        await expect(input).toBeFocused();
        await expect(input).toHaveValue(smokeLocation.city);
        await expect(input).toHaveCSS("font-size", "16px");
        await expect.poll(() => result.evaluate(el => el.getBoundingClientRect().bottom <= window.visualViewport!.height)).toBe(true);
        await simulateKeyboardPan(page, { height: 390, offsetTop: 0, toolbar: 0 });
        await expect(page.locator("html")).toHaveAttribute("data-keyboard-open", "false");
        await page.setViewportSize({ width: 390, height: 844 });
        await simulateKeyboardPan(page, { height: 844, offsetTop: 0, toolbar: 0 });
        await expect(input).toHaveValue(smokeLocation.city);
        await input.press("Escape");
        await expect(trigger).toBeFocused();
    });
    test("closing a rotated picker restores focus to the visible location control", async ({ page }) => {
        const { sheet } = await openLocation(page, true);
        await expect(sheet.getByRole("button", { name: "Close location selector" })).toBeFocused();
        await page.setViewportSize({ width: 844, height: 390 });
        await expect(sheet).toBeVisible();
        await sheet.getByRole("button", { name: "Close location selector" }).click();
        await expect(page.getByRole("button", { name: "Open location dropdown" })).toBeFocused();
    });
    test("automatic GPS denial preserves sign-in focus and explicit GPS still reports denial", async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await installPublicPageMocks(page);
        await page.addInitScript(() => {
            Object.defineProperty(navigator, "geolocation", {
                value: {
                    getCurrentPosition(_: unknown, denied: PositionErrorCallback) {
                        const reject = () => denied({ code: 1, message: "Permission denied" } as GeolocationPositionError);
                        if (document.querySelector('input[name="mobile"]')) reject();
                        else window.addEventListener("deny-position", reject, { once: true });
                    },
                },
            });
        });
        await page.goto("/");
        await page.getByRole("button", { name: /^(?:login|log in to esparex)$/i }).click();
        const phone = page.locator('input[name="mobile"]');
        await expect(phone).toBeFocused();
        await page.evaluate(() => window.dispatchEvent(new Event("deny-position")));
        await expect.poll(() => page.evaluate(() => localStorage.getItem("esparex_location_permission_blocked"))).toBe("true");
        await expect(phone).toBeFocused();
        await phone.press("Escape");
        await page.getByRole("button", { name: /^Current location:/ }).click();
        await page.getByRole("button", { name: /Use Current Location/i }).click();
        await page.evaluate(() => window.dispatchEvent(new Event("deny-position")));
        await expect(page.getByRole("heading", { name: "Geolocation is blocked" })).toBeVisible();
    });
    test("2. Verifies location storage persistence in real browser localStorage & cookie boundary", async ({ page }) => {
        const { trigger, sheet } = await openLocation(page, true);
        const id = "64b0000000000000000000bc";
        const area = { ...city, id, locationId: id, level: "area", display: "Central, Hyderabad" };
        await page.route(nearbyUrl, route => {
            expect(route.request().postDataJSON()).toEqual(city.coordinates);
            return fulfillJson(route, { success: true, data: [city, area, area] });
        });
        await page.route(searchUrl, route => fulfillJson(route, { success: true, data: [city] }));
        const input = sheet.getByRole("combobox");
        const recent = page.getByRole("group", { name: "Recent Locations" });
        await expect(recent).toHaveCount(0);
        await input.fill("Hyderabad");
        await page.getByRole("option", { name: city.display }).click();
        await expect(input).toBeHidden();
        await expect.poll(() => page.evaluate(() => decodeURIComponent(document.cookie))).toContain(city.id);
        await page.reload();
        await trigger.click();
        await expect(recent.getByRole("option")).toHaveText(city.display);
        await expect(page.getByRole("option")).toHaveText([city.display, area.display]);
        await input.fill("Hy");
        await expect(recent).toHaveCount(0);
        await input.fill("");
        await expect(page.getByRole("option")).toHaveCount(2);
        await input.press("End");
        await expect(input).toHaveAttribute("aria-activedescendant", "location-option-1");
        await input.press("Enter");
        await expect(input).toBeHidden();
        await expect.poll(() => page.evaluate(() => localStorage.getItem("esparex_location"))).toContain(id);
    });
});
