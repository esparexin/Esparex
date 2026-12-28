import { holdResource, installUserExperienceFixtures, reviewConversation, reviewListings } from "./fixtures/userExperience";
import { expectNoAxeViolations } from "./helpers/axeHelper";
import { expect, test } from "@playwright/test";
import {
  installAuthenticatedUserApiMocks,
  seedAuthenticatedUserSession,
  simulateKeyboardPan,
  smokeUser,
  envelope,
} from "./fixtures/authenticatedUserSession";

test.use({ video: "on", trace: "retain-on-failure", screenshot: "only-on-failure" });

test.describe("Mobile posting entry points", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });

  for (const status of ["guest", "none", "pending", "active"]) {
    test(`business shortcuts and keyboard visibility for ${status}`, async ({ page, context }) => {
      await installAuthenticatedUserApiMocks(page);
      if (status !== "guest") await seedAuthenticatedUserSession(context);
      await page.route("**/api/v1/chat/list**", route => route.fulfill({ json: envelope([reviewConversation]) }));
      const user = { ...smokeUser, businessStatus: status, businessId: status === "none" ? undefined : smokeUser.id };
      await page.route("**/api/v1/users/me", route => status === "guest"
        ? route.fulfill({ status: 401, json: { success: false } })
        : route.fulfill({ json: envelope(user) }));
      await page.goto("/");
      const nav = page.getByRole("navigation", { name: "Mobile footer navigation" });
      const more = page.getByRole("button", { name: "More actions" });
      await expect(nav).toBeVisible();
      await expect(page.getByRole("button", { name: "Open navigation drawer" })).toHaveCount(0);
      const post = nav.getByRole("button", { name: "Create a new listing" });
      await expect(post).toBeVisible();
      const box = await post.boundingBox();
      expect(box!.x + box!.width / 2).toBeCloseTo(page.viewportSize()!.width / 2, 0);
      if (status === "guest") {
        await expect(page.locator("[data-mobile-footer]").getByRole("button")).toHaveCount(5);
        for (const name of ["Chat", "Account"]) {
          const trigger = nav.getByRole("button", { name, exact: true });
          await trigger.tap();
          const dialog = page.getByRole("dialog", { name: "Authentication" });
          await expect(dialog).toBeVisible();
          await page.keyboard.press("Escape");
          await expect(trigger).toBeFocused();
        }
        await page.getByRole("button", { name: /Business registration/ }).tap();
        await expect(page.getByRole("dialog", { name: "Authentication" })).toBeVisible();
        return;
      }
      await expect(nav.getByRole("link", { name: `${reviewConversation.unreadBuyer} Chat` })).toHaveAttribute("href", "/account/messages");
      await expect(nav.getByRole("link", { name: "Account" })).toHaveAttribute("href", "/account/profile#more");
      await more.tap();
      await expect(page.getByRole("menuitem", { name: "Create Smart Alert" })).toBeVisible();
      const business = page.getByRole("menuitem", { name: /business/i });
      await expect(page.getByRole("menuitem", { name: "Post Service" })).toHaveCount(status === "active" ? 1 : 0);
      await expect(business).toHaveAttribute("href", status === "none" ? "/account/business/apply" : "/account/business");
      await page.keyboard.press("Escape");
      await page.locator("#header-mobile-search").focus();
      await simulateKeyboardPan(page);
      await expect(nav).toBeHidden();
      await expect(more).toBeHidden();
    });
  }
});

test.describe("Post-Ad Intercepted Modal & Governance Audit", () => {
  test.beforeEach(async ({ page, context }) => {
    await installAuthenticatedUserApiMocks(page);
    await seedAuthenticatedUserSession(context);
  });

  test("lazy Post Ad supports cancelling a slow load and reopening", async ({ page }) => {
    await installUserExperienceFixtures(page);
    await page.goto("/");
    const trigger = page.getByRole("button", { name: /^(Create a new listing|Post Ad)$/ });
    await expect(trigger).toBeEnabled();
    const release = await holdResource(page, "**/_next/static/chunks/*.js");
    try {
      await trigger.focus();
      await page.keyboard.press("Enter");
      const loading = page.getByRole("dialog", { name: "Loading modal" });
      await expect(loading).toBeVisible();
      await expect(loading.getByRole("button", { name: "Close dialog" })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(loading).toHaveCount(0);
      await expect(trigger).toBeFocused();
    } finally {
      release();
    }
    await trigger.click();
    await expect(page.getByRole("dialog", { name: "Post Ad" })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(1);
  });

  test("1. Intercepted modal navigation retains background DOM and updates URL", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    // Click "Post Ad" from Header
    const postAdBtn = page.getByRole("button", { name: /^(Create a new listing|Post Ad)$/ });
    await expect(postAdBtn).toBeVisible();
    const trigger = await postAdBtn.elementHandle();
    await postAdBtn.click();

    // Verify URL updates to /post-ad
    await page.waitForURL("**/post-ad");
    expect(page.url()).toContain("/post-ad");

    // Verify modal overlay is visible with aria-modal="true"
    const dialog = page.getByRole("dialog", { name: "Post Ad" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(await trigger.evaluate(node => node.isConnected)).toBe(true);
    await page.goBack();
    await expect(dialog).toHaveCount(0);
    await page.goForward();
    await expect(dialog).toBeVisible();
  });

  test("2. Direct route navigation renders standalone page shell cleanly", async ({ page }) => {
    await page.goto("/post-ad");
    await page.waitForLoadState("networkidle");

    // Address bar direct navigation should load standalone page shell
    await expect(page).toHaveURL(/\/post-ad$/);
    const container = page.locator("main").first();
    await expect(container).toBeVisible();
  });

  test("3. Focus management & Escape key handling", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const postAdBtn = page.getByRole("button", { name: /^(Create a new listing|Post Ad)$/ });
    await postAdBtn.click();

    const dialog = page.getByRole("dialog", { name: "Post Ad" });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(postAdBtn).toBeFocused();
  });

  test("4. Mobile viewport safe-area padding & responsive layout", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/post-ad");
    await page.waitForLoadState("networkidle");

    // Verify page renders without horizontal scroll overflow
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(375);
  });
});

test.describe("Listing owner controls", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, colorScheme: "dark" });

  test.beforeEach(async ({ page }) => {
    await seedAuthenticatedUserSession(page.context());
    await installUserExperienceFixtures(page);
  });

  test("service retains a single title across breakpoints and a readable owner notice", async ({ page }) => {
    const service = reviewListings[1]!;
    await page.goto(`/services/${service.seoSlug}-${service.id}`);
    const heading = page.locator("h1").filter({ hasText: service.title });
    await expect(heading).toHaveCount(1);
    await expect(heading).toBeVisible();
    const notice = page.getByText("You're viewing your active listing");
    await expect(notice).toBeVisible();
    await expectNoAxeViolations(page, { include: ["main"] });
    const original = await heading.elementHandle();
    await page.setViewportSize({ width: 1280, height: 812 });
    await expect(heading).toHaveCount(1);
    await expect(heading).toBeVisible();
    expect(await original.evaluate(node => node.isConnected)).toBe(true);
  });

  test("Next only advances and cancelling the shop photo picker keeps review open", async ({ page }) => {
    await page.goto("/business/edit");
    const form = page.locator("#business-profile-wizard-form");
    await form.evaluate(node => node.addEventListener("submit", event => {
      event.preventDefault();
      event.stopImmediatePropagation();
      node.dataset.submitted = "true";
    }, true));
    await page.getByRole("textbox", { name: /Full address/i }).fill("Fixture business street, Hyderabad 500001");
    await page.getByRole("button", { name: "Next", exact: true }).tap();
    const add = page.getByRole("button", { name: "Add shop photo", exact: true });
    await expect(add).toBeVisible();
    await expect(form).not.toHaveAttribute("data-submitted", "true");
    await add.tap();
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Choose from Gallery" }).tap();
    await (await chooser).setFiles([]);
    await expect(add).toBeVisible();
    await expect(form.getByText(/already added the maximum/)).toHaveCount(0);
    await expect(form).not.toHaveAttribute("data-submitted", "true");
  });
});
