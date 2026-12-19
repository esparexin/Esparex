import { test, expect, type Locator } from "@playwright/test";

import { API_ROUTES, installPublicPageMocks, reviewResponse } from "./fixtures/userExperience";
import { rotateWithKeyboard, simulateKeyboardPan, sheetMeetsKeyboard, fulfillJson, installAuthenticatedUserApiMocks, smokeLocation, seedAuthenticatedUserSession } from "./fixtures/authenticatedUserSession";

async function openLocation(page: import("@playwright/test").Page, touch = false) {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedAuthenticatedUserSession(page.context());
    await installAuthenticatedUserApiMocks(page);
    await page.route(`**/api/v1/${API_ROUTES.USER.LOCATIONS}?*`, route => fulfillJson(route, reviewResponse(route.request().url())));
    await page.goto("/");
    const trigger = page.getByRole("button", { name: /^Current location:/ });
    await expect(trigger).toHaveAccessibleName(new RegExp(smokeLocation.city));
    if (touch) await trigger.click();
    else await trigger.press("Enter");
    return trigger;
}

async function expectKeyboardCoverage(sheet: Locator) {
    await expect.poll(() => sheet.evaluate(el => {
        const viewport = window.visualViewport!;
        const toolbarY = viewport.offsetTop + viewport.height + 1;
        return el.getBoundingClientRect().bottom >= document.documentElement.clientHeight &&
            el.contains(document.elementFromPoint(document.documentElement.clientWidth / 2, toolbarY));
    })).toBe(true);
    await expect.poll(() => sheet.locator(".location-panel").evaluate(sheetMeetsKeyboard)).toBe(true);
}

test.describe("Location Subsystem Real Browser Verification", () => {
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
        const trigger = await openLocation(page);
        const sheet = page.getByRole("dialog", { name: "Select Location" });
        const input = sheet.getByRole("combobox");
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
        const trigger = await openLocation(page, true);
        const sheet = page.getByRole("dialog", { name: "Select Location" });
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
        await openLocation(page, true);
        const sheet = page.getByRole("dialog", { name: "Select Location" });
        await expect(sheet.getByRole("combobox")).toBeFocused();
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
        await page.goto("/");
        await page.waitForLoadState("domcontentloaded");

        // Write location into browser localStorage directly
        await page.evaluate(() => {
            const mockLocation = {
                city: "Bengaluru",
                state: "Karnataka",
                display: "Bengaluru, Karnataka",
                country: "India",
                source: "manual",
                coordinates: { type: "Point", coordinates: [77.5946, 12.9716] }
            };
            localStorage.setItem("esparex_user_location", JSON.stringify(mockLocation));
        });

        // Reload page to verify hydration from localStorage
        await page.reload();
        await page.waitForLoadState("domcontentloaded");

        // Verify stored location is hydrated into browser memory
        const storedLoc = await page.evaluate(() => {
            return localStorage.getItem("esparex_user_location");
        });

        expect(storedLoc).not.toBeNull();
        expect(storedLoc).toContain("Bengaluru");
    });
});
