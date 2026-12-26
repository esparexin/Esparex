import { test, expect } from "@playwright/test";
import { envelope, fulfillJson, installAuthenticatedUserApiMocks, seedAuthenticatedUserSession } from "./fixtures/authenticatedUserSession";

test.beforeEach(async ({ page, context }) => {
    await seedAuthenticatedUserSession(context);
    await installAuthenticatedUserApiMocks(page);
    await page.route("**/socket.io/**", route => route.abort());
    await page.route("**/api/v1/chat/list**", route => fulfillJson(route, envelope([])));
    await page.goto("/account/settings", { waitUntil: "domcontentloaded" });
    await page.getByRole("switch").first().waitFor();
    await page.waitForFunction(() => !!window.__esparex_emitPopup && !!window.__esparex_notify);
});

test("1. Triggers notification and verifies visual rendering in real Chromium browser DOM", async ({ page }) => {
    const toggle = page.getByRole("switch").first();
    await toggle.focus();
    await page.evaluate(() => window.__esparex_notify?.success("Changes saved", { duration: 1500 }));
    const status = page.getByRole("status").filter({ hasText: "Changes saved" });
    await expect(status).toBeVisible();
    const card = status.locator("..");
    await expect(card).toHaveCSS("position", "fixed");
    expect(await card.evaluate(el => Number(getComputedStyle(el).zIndex))).toBeGreaterThan(0);
    await expect(toggle).toBeFocused();
    await toggle.click({ trial: true });
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(status).toHaveCount(0, { timeout: 3500 });
});

test("2. Verifies popup survives client-side route transitions", async ({ page }) => {
    await page.evaluate(() => window.__esparex_notify?.info("Route survival", { duration: 30000 }));
    const status = page.getByRole("status").filter({ hasText: "Route survival" });
    await expect(status).toBeVisible();
    await page.evaluate(() => {
        window.history.pushState({}, "", "/search");
        window.dispatchEvent(new Event("popstate"));
    });
    await expect(page).toHaveURL(/\/search$/);
    await expect(status).toBeVisible();
});

test("3. Verifies error notifications persist until manually dismissed", async ({ page }) => {
    const toggle = page.getByRole("switch").first();
    await toggle.focus();
    await page.evaluate(() => window.__esparex_notify?.error("Save failed", { duration: 1 }));
    const dialog = page.getByRole("dialog").filter({ hasText: "Save failed" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Dismiss notification" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(toggle).toBeFocused();
});

test("retry respects the server delay and invokes the action once", async ({ page }) => {
    await page.evaluate(() => {
        let attempts = 0;
        window.__esparex_emitPopup?.({
            type: "error", title: "Try again", message: "Please wait", retryAfter: 2,
            actions: [{ label: "Retry", isRetry: true, action: () => {
                document.body.dataset.attempts = String(++attempts);
            } }],
        });
    });
    const retry = page.getByRole("button", { name: /^Retry/ });
    await expect(retry).toBeDisabled();
    await expect(retry).toBeEnabled();
    await retry.click();
    await expect(page.locator("body")).toHaveAttribute("data-attempts", "1");
    await expect(retry).toHaveCount(0);
});

test("account deletion focuses invalid input and retains edits after failure", async ({ page }) => {
    let requests = 0;
    await page.route("**/api/v1/users/me", route => {
        if (route.request().method() !== "DELETE") return route.fallback();
        requests++;
        return fulfillJson(route, { success: false, message: "Could not delete account" }, 500);
    });
    const trigger = page.getByRole("button", { name: "Delete Account", exact: true });
    await trigger.focus();
    await trigger.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Delete account?" });
    const submit = dialog.getByRole("button", { name: "Delete account" });
    const confirm = dialog.getByPlaceholder("Enter delete");
    await submit.click();
    await expect(confirm).toBeFocused();
    await expect(confirm).toHaveAttribute("aria-invalid", "true");
    expect(requests).toBe(0);
    const feedback = dialog.getByPlaceholder("How could we have improved?");
    await feedback.fill("Keep this feedback");
    const viewport = page.viewportSize();
    if (viewport) await page.setViewportSize({ width: viewport.width, height: 360 });
    await confirm.fill("delete");
    await expect(confirm).toBeInViewport({ ratio: 1 });
    await expect(submit).toBeInViewport({ ratio: 1 });
    if (viewport) await page.setViewportSize(viewport);
    await submit.click();
    await expect(dialog.getByRole("alert")).toBeVisible();
    await expect(feedback).toHaveValue("Keep this feedback");
    await expect(confirm).toHaveValue("delete");
    await expect(submit).toBeEnabled();
    expect(requests).toBe(1);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
});
