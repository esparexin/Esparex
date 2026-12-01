import { test, expect } from "@playwright/test";
import { fulfillJson } from "./fixtures/authenticatedUserSession";

// =============================================================================
// CONFIGURATION: Critical Routes to Protect
// =============================================================================

const publicPages = [
    { name: "Home", path: "/" },
    { name: "Search", path: "/search" },
];

// =============================================================================
// GLOBAL UI RULES
// =============================================================================

test.describe("🛡️ UI GOVERNANCE GUARDS", () => {
    test.beforeEach(async ({ page }) => {
        await page.route(/\/api\/v1\/health\/?$/, (route) =>
            fulfillJson(route, { success: true, status: "ok", mode: "ui-governance" })
        );
        await page.route(/\/api\/v1\/catalog\/categories(\?.*)?$/, (route) =>
            fulfillJson(route, {
                success: true,
                data: [
                    {
                        id: "64b000000000000000000001",
                        _id: "64b000000000000000000001",
                        name: "Smartphones",
                        slug: "smartphones",
                        icon: "smartphone",
                        status: "live",
                    },
                ],
            })
        );
        await page.route(/\/api\/v1\/listings\/home(\?.*)?$/, (route) =>
            fulfillJson(route, { success: true, data: { featured: [], recent: [], promoted: [] } })
        );
        await page.route(/\/api\/v1\/listings(\?.*)?$/, (route) =>
            fulfillJson(route, { success: true, data: { items: [], total: 0 } })
        );
    });

    // -------------------------------------------------------------------------
    // 1. PUBLIC PAGES (No Auth Required)
    // -------------------------------------------------------------------------

    for (const { name, path } of publicPages) {
        test(`[Public] ${name} (${path}) must follow strict UI rules`, async ({ page }) => {
            console.log(`Testing ${name} at ${path}`);
            await page.goto(path);

            // ✅ Rule 1: One Primary Section
            // Ensures content doesn't double-render
            const primarySections = page.locator("section[data-primary]");
            await expect(primarySections, `[${name}] Must have exactly 1 primary section`).toHaveCount(1);

            // ✅ Rule 2: Header Appears Once (Visible Only)
            const headers = page.locator("header").filter({ visible: true });
            await expect(headers, `[${name}] Must have exactly 1 visible header`).toHaveCount(1);

            // ✅ Rule 3: Empty State vs Content (Heuristic)
            // If explicit empty state exists, heavy content grids should NOT exist
            const emptyState = page.locator('[data-testid="empty-state"]');
            const dataGrid = page.locator('[data-testid="data-grid"]');

            if (await emptyState.isVisible()) {
                await expect(dataGrid, `[${name}] Empty state is visible, so data grid must be hidden`).not.toBeVisible();
            }

            // ✅ Rule 4: Mobile Layout Guard
            // Switch to Mobile
            await page.setViewportSize({ width: 375, height: 812 });

            // Re-verify: Mobile should NOT duplicate DOM
            await expect(primarySections, `[${name}] Mobile: Must still have 1 primary section`).toHaveCount(1);
            await expect(headers, `[${name}] Mobile: Must still have 1 header`).toHaveCount(1);
        });
    }

    test("public content has one main landmark and a working keyboard bypass", async ({ page }) => {
        await page.goto("/about");

        const main = page.getByRole("main");
        const skip = page.getByRole("link", { name: "Skip to main content" });
        await expect(main).toHaveCount(1);
        await expect(main.getByRole("heading", { level: 1 })).toHaveText("About Esparex");
        await expect(page.getByRole("contentinfo")).toHaveCount(1);
        await page.keyboard.press("Tab");
        await expect(skip).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(main).toBeFocused();
    });

    test("mobile navigation drawer and consent dismiss expose full touch targets", async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 812 });
        await page.goto("/");

        const menu = page.getByRole("button", { name: "Open navigation drawer" });
        const dismiss = page.getByRole("button", { name: "Dismiss cookie banner" });
        await expect(menu).toBeVisible();
        await expect(dismiss).toHaveCount(1);
        for (const control of [menu, dismiss]) {
            await expect(control).toBeVisible();
            const box = await control.boundingBox();
            expect(box?.width).toBeGreaterThanOrEqual(44);
            expect(box?.height).toBeGreaterThanOrEqual(44);
        }
    });

    test("sign-in dialog keeps keyboard focus and uses full-sized controls", async ({ page }) => {
        await page.goto("/");

        const login = page.getByRole("button", { name: /^(?:login|log in to esparex)$/i });
        await login.click();
        const dialog = page.getByRole("dialog", { name: "Authentication" });
        await expect(dialog.locator('input[name="mobile"]')).toBeFocused();

        for (const name of ["Back", "Close"]) {
            const box = await dialog.getByRole("button", { name, exact: true }).boundingBox();
            expect(box?.width).toBeGreaterThanOrEqual(44);
            expect(box?.height).toBeGreaterThanOrEqual(44);
        }
        await page.keyboard.press("Escape");
        await expect(dialog).toHaveCount(0);
        await expect(login).toBeFocused();
    });

    test("sign-in actions stay reachable when the visible height shrinks", async ({ page }) => {
        await page.setViewportSize({ width: 760, height: 700 });
        await page.goto("/");
        await page.getByRole("button", { name: /^(?:login|log in to esparex)$/i }).click();

        const dialog = page.getByRole("dialog", { name: "Authentication" });
        await expect(dialog.locator('input[name="mobile"]')).toBeFocused();
        await page.setViewportSize({ width: 760, height: 340 });

        await expect.poll(() => dialog.evaluate((element) => {
            const { top, bottom } = element.getBoundingClientRect();
            const viewport = window.visualViewport;
            const visibleTop = viewport?.offsetTop ?? 0;
            return top >= visibleTop && bottom <= visibleTop + (viewport?.height ?? window.innerHeight);
        })).toBe(true);

        const submit = dialog.getByRole("button", { name: /WhatsApp OTP|Connecting/ });
        await submit.scrollIntoViewIfNeeded();
        await expect(submit).toBeInViewport({ ratio: 1 });
        await expect(dialog.getByRole("button", { name: "Close", exact: true })).toBeInViewport({ ratio: 1 });
    });

});
