import { devices, test, expect, type Locator } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers/axeHelper";
import { checkListingNavigation, checkPendingSwipe, holdResource, installPublicPageMocks, rowTransitionResponse } from "./fixtures/userExperience";
import { rotateWithKeyboard, savedAdsPage, fulfillJson, installAuthenticatedUserApiMocks, seedAuthenticatedUserSession } from "./fixtures/authenticatedUserSession";
import { checkPublicBoot } from "./helpers/reviewPerformance";
async function expectTouchTarget(control: Locator) {
    // Wait for actionability and stable bounds without activating the control.
    await control.click({ trial: true });
    const box = await control.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
}

test.describe("🛡️ UI GOVERNANCE GUARDS", () => {
    test.beforeEach(async ({ page }) => installPublicPageMocks(page));
    test("home renders while health is pending", ({ page }) => checkPublicBoot(page, "hold-health"));
    test("detail breadcrumbs clear the header and saved controls retain focus", async ({ page, context }) => {
        test.skip(!process.env.UI_UX_EVIDENCE_DIR, "Requires the local SSR listing fixtures");
        await seedAuthenticatedUserSession(context);
        await checkListingNavigation(page);
    });

    test("late font delivery keeps mobile feed text in place", async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        const release = await holdResource(page, "**/*.woff2");
        await page.goto("/", { waitUntil: "commit" });
        const labels = page.locator("#home-feed-heading, [aria-label='Listing type filter'] [role=tab]");
        const widths = () => labels.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().width));
        await expect(labels.first()).toBeVisible();
        await page.waitForFunction(() => performance.getEntriesByName("first-contentful-paint").length > 0);
        const before = await widths();
        release();
        await page.evaluate(() => document.fonts.ready);
        expect(before.length).toBeGreaterThan(1);
        expect(await widths()).toEqual(before);
    });

    for (const [name, path] of [["Home", "/"], ["Search", "/search"]]) {
        test(`[Public] ${name} (${path}) must follow strict UI rules`, async ({ page }) => {
            await page.goto(path);
            const primarySections = page.locator("section[data-primary]");
            const headers = page.locator("header").filter({ visible: true });
            if (await page.locator('[data-testid="empty-state"]').isVisible()) {
                await expect(page.locator('[data-testid="data-grid"]')).not.toBeVisible();
            }
            for (const width of [320, 360, 375, 390, 430, 768, 1024, 1280, 1366, 1440, 1920]) {
                await page.setViewportSize({ width, height: width === 375 ? 812 : 844 });
                await expect(primarySections).toHaveCount(1);
                await expect(headers).toHaveCount(1);
                await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), { message: `${name} at ${width}px` }).toBeLessThanOrEqual(width);
            }
        });
    }

    for (const signedIn of [false, true]) {
        test(`desktop header stays in place during session restore (signed in: ${signedIn})`, async ({ page, context }) => {
            await page.setViewportSize({ width: 1280, height: 844 });
            if (signedIn) {
                await seedAuthenticatedUserSession(context);
                await installAuthenticatedUserApiMocks(page);
            }
            const release = await holdResource(page, "**/_next/static/**/*.js*");
            await page.goto("/", { waitUntil: "commit" });
            const search = page.locator("#header-desktop-search");
            const post = page.locator("header").getByRole("button", { name: "Post Ad", exact: true });
            const bounds = () => Promise.all([search.boundingBox(), post.boundingBox(), post.locator("..").boundingBox()]);
            await expect(search).toBeVisible();
            const before = await bounds();
            release();
            await expect(page.getByRole("button", { name: signedIn ? "Open account menu" : "Login", exact: true })).toBeVisible();
            expect(await bounds()).toEqual(before);
        });
    }

    test("tablet search and footer stay stable as the local feed empties", async ({ page, context }) => {
        await page.setViewportSize({ width: 768, height: 844 });
        await seedAuthenticatedUserSession(context);
        await installAuthenticatedUserApiMocks(page);
        await page.route("**/api/v1/users/saved-ads**", route => {
            const devices = rowTransitionResponse(new URL("/?listingType=ad", route.request().url()).href);
            return fulfillJson(route, savedAdsPage(devices.data.ads.slice(0, 1)));
        });
        const release = await holdResource(page, "**/_next/static/**/*.js*");
        await page.goto("/", { waitUntil: "commit" });
        const footer = page.getByRole("contentinfo");
        const before = await footer.boundingBox();
        release();
        await expect(page.getByText("No listings available right now.")).toBeVisible();
        expect(await footer.boundingBox()).toEqual(before);
        expect(before?.y).toBe(page.viewportSize()?.height);
        expect((await page.locator("#header-desktop-search").boundingBox())?.width).toBeGreaterThan(180);
        await page.setViewportSize({ width: 390, height: 844 });
        expect((await footer.boundingBox())?.y).toBe(page.viewportSize()?.height);
        await page.route("**/api/v1/listings/home?**", route => fulfillJson(route, rowTransitionResponse(route.request().url())));
        await checkPendingSwipe(page);
    });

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
        await page.setViewportSize(devices["iPhone 13 Mini"].viewport);
        await page.goto("/");

        const buttons = page.locator("[data-mobile-footer]").getByRole("button");
        const dismiss = page.getByRole("button", { name: "Dismiss cookie banner" });
        await expect(dismiss).toHaveCount(1);
        for (const control of [...await buttons.all(), dismiss]) {
            await expectTouchTarget(control);
        }
    });

    test("sign-in dialog keeps keyboard focus and uses full-sized controls", async ({ page }) => {
        await page.goto("/");

        const login = page.getByRole("button", { name: /^(?:login|account)$/i });
        await login.click();
        const dialog = page.getByRole("dialog", { name: "Authentication" });
        await expect(dialog.locator('input[name="mobile"]')).toBeFocused();

        for (const name of ["Back", "Close"]) {
            await expectTouchTarget(dialog.getByRole("button", { name, exact: true }));
        }
        await page.keyboard.press("Escape");
        await expect(dialog).toHaveCount(0);
        await expect(login).toBeFocused();
    });

    test("sign-in actions stay reachable when the visible height shrinks", async ({ page }) => {
        await page.setViewportSize({ width: 760, height: 700 });
        await page.goto("/");
        await page.getByRole("button", { name: /^(?:login|account)$/i }).click();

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
        await rotateWithKeyboard(page);
        await expect.poll(() => dialog.locator('input[name="mobile"]').evaluate(el => el.getBoundingClientRect().bottom <= window.visualViewport!.height)).toBe(true);
    });

    for (const width of [320, 390, 768]) {
        test(`filter drawer stays in bounds and restores keyboard focus at ${width}px`, async ({ page }) => {
            await page.setViewportSize({ width, height: 700 });
            await page.goto("/search");
            const trigger = page.getByRole("button", { name: "Open search filters" });
            await trigger.click();
            const dialog = page.getByRole("dialog", { name: "Filters", exact: true });
            await expect(dialog).toBeVisible();
            await expect.poll(() => dialog.evaluate(element => {
                const box = element.getBoundingClientRect();
                return box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight;
            })).toBe(true);
            const budget = dialog.getByRole("button", { name: "Budget", exact: true });
            await budget.click();
            await expect(budget).toHaveAttribute("aria-pressed", "true");
            for (const name of ["Minimum price in rupees", "Maximum price in rupees"]) {
                const input = dialog.getByRole("spinbutton", { name });
                await expect(input).toBeVisible();
                if (width < 768) await expect(input).toHaveCSS("font-size", "16px");
            }
            for (const name of ["Clear All", "Apply Filters", "Close sheet"]) {
                const action = dialog.getByRole("button", { name, exact: true });
                await expect(action).toBeInViewport({ ratio: 1 });
                if (width < 768) expect((await action.boundingBox())?.height).toBeGreaterThanOrEqual(44);
            }
            await expectNoAxeViolations(page, { include: ['[role="dialog"]'] });
            for (let step = 0; step < 24; step++) {
                await page.keyboard.press(step < 12 ? "Tab" : "Shift+Tab");
                expect(await dialog.evaluate(element => element.contains(document.activeElement))).toBe(true);
            }
            await page.keyboard.press("Escape");
            await expect(dialog).toBeHidden();
            await expect(trigger).toBeFocused();
        });
    }

    test("footer destinations render once and mobile discovery actions have full touch targets", async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto("/search");
        const footer = page.getByRole("contentinfo");
        await expect(footer.getByRole("navigation", { name: "Footer", exact: true }).getByRole("link")).toHaveCount(8);
        await expect(footer.locator('a[href="/privacy"]')).toHaveCount(1);
        for (const name of ["Open search filters", "Switch to list view", "Sort listings, current Newest"]) {
            await expectTouchTarget(page.getByRole("button", { name, exact: true }));
        }
        await page.getByRole('button', { name: 'Switch to list view' }).click();
        const grid = page.getByRole('button', { name: 'Switch to grid view' });
        await expect(grid).toBeFocused();
        await grid.press('Enter');
        await expect(page.getByRole('button', { name: 'Switch to list view' })).toBeFocused();
        await expect(page.locator('body')).toHaveJSProperty('scrollWidth', 390);
    });
    test("sorting results preserves the reader's scroll position", async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 520 });
        await page.goto("/search");
        const sort = page.getByRole("button", { name: "Sort listings, current Newest" });
        await expect(sort).toBeVisible();
        await expect(page.getByText("No listings found", { exact: true })).toBeVisible();
        await page.evaluate(() => window.scrollTo({ top: 24, behavior: "instant" }));
        await expect.poll(() => page.evaluate(() => scrollY)).toBe(24);
        await sort.click();
        await page.getByRole("menuitem", { name: "Price: Low to High" }).click();
        await expect(page).toHaveURL(/sort=price_low_high/);
        await expect(page.getByRole("button", { name: "Sort listings, current Price: Low to High" })).toBeFocused();
        await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
        expect(await page.evaluate(() => scrollY)).toBe(24);
    });

    test("authenticated shortcuts move keyboard focus into the alert dialog", async ({ page, context }) => {
        await seedAuthenticatedUserSession(context);
        await installAuthenticatedUserApiMocks(page);
        await page.setViewportSize({ width: 360, height: 740 });
        await page.goto("/");
        const trigger = page.getByRole("button", { name: "More actions" });
        await trigger.press("Enter");
        const create = page.getByRole("menuitem", { name: "Create Smart Alert" });
        await page.keyboard.press("Home");
        await expect(create).toBeFocused();
        await page.keyboard.press("Enter");
        const dialog = page.getByRole("dialog", { name: "Create Smart Alert" });
        await expect(dialog).toBeVisible();
        await expect.poll(() => dialog.evaluate(el => el.contains(document.activeElement))).toBe(true);
        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
        await expect(trigger).toBeFocused();
    });
});
