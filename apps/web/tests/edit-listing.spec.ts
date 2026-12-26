import { test, expect, Page } from "@playwright/test";
import { seedAuthenticatedUserSession } from "./fixtures/authenticatedUserSession";
import { installUserExperienceFixtures, reviewListings } from "./fixtures/userExperience";
import { expectNoAxeViolations } from "./helpers/axeHelper";
import { interceptEditListing } from "./helpers/listingInterceptors";
import { installEditRoutes } from './editListingRoutes';
import { mockListingId, mockListing } from './editListingFixtures';

// Wraps a data payload in the standard API envelope used by unwrapApiPayload / toApiResult.
test.describe("📝 EDIT AD - End-to-End Regression Suite", () => {

    test.beforeEach(installEditRoutes);

    // Helper: navigate to the edit page and wait for full hydration
    async function gotoEditPage(page: Page) {
        await page.goto(`/edit-ad/${mockListingId}`);
        await page.waitForLoadState("load", { timeout: 10_000 });

        // Wait for the EditAdWrapper to render (or an error boundary to show)
        await expect(
            page.locator(".edit-ad-wrapper")
                .or(page.locator("text=Error Loading Listing"))
                .or(page.locator("text=Listing not found"))
                .first()
        ).toBeVisible({ timeout: 25_000 });

        // Fail fast with a clear message if listing fetch returned null
        if (await page.locator("text=Error Loading Listing").isVisible()) {
            throw new Error("EditAdWrapper is in error state — listing fetch likely returned null");
        }
    }

    // TEST 1 & 2: Load Existing Listing + Locked Identity Fields
    test("1. Load Existing Listing & 2. Locked Identity Fields", async ({ page }) => {
        await gotoEditPage(page);

        // Editing banner from EditAdWrapper
        await expect(page.getByText(/changes to title.*may require re-approval/i)).toBeVisible();

        // Verify pre-populated form fields (Step 2 is active in edit mode)
        const titleInput = page.locator('input[name="title"]');
        const descInput  = page.locator('textarea[name="description"]');
        const priceInput = page.locator('input[name="price"]');

        await expect(titleInput).toHaveValue(mockListing.title, { timeout: 10_000 });
        await expect(descInput).toHaveValue(mockListing.description);
        await expect(priceInput).toHaveValue(mockListing.price.toString());

        // Navigate back to Step 1 and confirm identity fields are locked
        const backBtn = page.locator("text=← Back to Step 1");
        if (await backBtn.count() > 0) {
            await backBtn.first().click();
            await page.waitForTimeout(1000);

            const categoryBtn = page.locator("button", { hasText: "Smartphones" }).first();
            if (await categoryBtn.count() > 0) {
                const cls = await categoryBtn.getAttribute("class") ?? "";
                expect(cls.toLowerCase()).toMatch(/cursor-not-allowed|disabled|opacity-50/);
            }
        }
    });

    // TEST 3: Non-Sensitive Edit
    test("3. Non-Sensitive Edit", async ({ page }) => {
        let capturedPayload: Record<string, unknown> | null = null;

        await interceptEditListing(page, mockListingId, {
            listing: { ...mockListing, status: "live" },
            onRequest: (payload) => { capturedPayload = payload; }
        });

        await gotoEditPage(page);

        const saveBtn = page.locator('button:has-text("Save Changes")');
        await expect(saveBtn).toBeVisible();
        await saveBtn.click();

        await page.waitForTimeout(2_000);
        expect(capturedPayload).not.toBeNull();
    });

    // TEST 4: Sensitive Edit — triggers re-review
    test("4. Sensitive Edit (Triggers Re-review)", async ({ page }) => {
        let capturedPayload: Record<string, unknown> | null = null;

        await interceptEditListing(page, mockListingId, {
            listing: { ...mockListing, status: "pending" },
            onRequest: (payload) => { capturedPayload = payload; }
        });

        await gotoEditPage(page);

        const titleInput = page.locator('input[name="title"]');
        await expect(titleInput).toHaveValue(mockListing.title);
        await titleInput.fill("Modified iPhone 14");
        await titleInput.blur();

        const saveBtn = page.locator('button:has-text("Save Changes")');
        await saveBtn.click();

        await page.waitForTimeout(2_000);

        if (!capturedPayload) throw new Error("PATCH payload was not captured");
        expect(capturedPayload.title).toBe("Modified iPhone 14");
    });

    // TEST 5 & 6: Remove Existing Image + Add New Image
    test("5. Remove Existing Image & 6. Add New Image", async ({ page }) => {
        let capturedPayload: Record<string, unknown> | null = null;

        await interceptEditListing(page, mockListingId, {
            listing: { ...mockListing, status: "pending" },
            onRequest: (payload) => { capturedPayload = payload; }
        });

        await gotoEditPage(page);

        // Remove the first existing image
        const removeButton = page.locator('button[aria-label^="Remove photo"]').first();
        await expect(removeButton).toBeVisible();
        await removeButton.click();

        // Confirm removal in the AlertDialog (replaced window.confirm in popup remediation)
        const confirmDialog = page.locator('[role="alertdialog"]');
        await expect(confirmDialog).toBeVisible({ timeout: 5_000 });
        await confirmDialog.locator('button:has-text("Remove")').click();

        // Upload a replacement image (target gallery input specifically to avoid strict mode violation with camera input)
        const fileInput = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last()).first();
        const validImageBuffer = Buffer.from(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=",
            "base64"
        );
        await fileInput.setInputFiles({
            name:     "new-image.png",
            mimeType: "image/png",
            buffer:   validImageBuffer,
        });

        // Wait for the blob preview to confirm async compression/processing is done
        await expect(page.locator('img[src^="blob:"]').or(page.locator('img[alt^="Photo 2"]')).first()).toBeVisible({ timeout: 10_000 });

        const saveBtn = page.locator('button:has-text("Save Changes")');
        await saveBtn.click();

        await page.waitForTimeout(2_000);

        if (!capturedPayload) throw new Error("PATCH payload was not captured");
        expect(capturedPayload.images).toBeDefined();
    });

    // TEST 9: Validation Errors
    test("9. Validation Errors", async ({ page }) => {
        await gotoEditPage(page);

        const titleInput = page.locator('input[name="title"]');
        await expect(titleInput).toBeVisible();
        await titleInput.fill("");
        await titleInput.blur();

        await page.locator('button:has-text("Save Changes")').click();

        await expect(
            page.locator("text=Title must be at least").or(page.locator('[role="alert"]')).first()
        ).toBeVisible({ timeout: 5_000 });
    });

    // TEST 10: Network Failure Recovery
    test("10. Network Failure Recovery", async ({ page }) => {
        await interceptEditListing(page, mockListingId, {
            listing: mockListing,
            abort: true
        });

        await gotoEditPage(page);

        await page.locator('button:has-text("Save Changes")').click();

        await expect(
            page.locator("text=failed")
                .or(page.locator('[role="alert"]'))
                .or(page.locator("text=Error"))
                .or(page.locator("text=error"))
                .first()
        ).toBeVisible({ timeout: 10_000 });
    });

    // TEST 11: Navigation Guard Regression Test
    test("11. Navigation Guard Regression Test", async ({ page }) => {
        await gotoEditPage(page);

        const saveBtn = page.locator('button:has-text("Save Changes")');
        await expect(saveBtn).toBeVisible();
        await saveBtn.click();

        await expect(
            page.locator("text=Device Updated").or(page.locator("text=Device Submitted"))
        ).toBeVisible({ timeout: 10_000 });

        const doneBtn = page.locator('button:has-text("Done")');
        await expect(doneBtn).toBeVisible();
        await doneBtn.click();

        await expect(page.locator("text=Unsaved Changes")).not.toBeVisible();
    });
});

test("owner promotion choices support keyboard selection without purchasing", async ({ page, context }) => {
    test.skip(!process.env.UI_UX_EVIDENCE_DIR, "Requires the local SSR listing fixtures");
    await seedAuthenticatedUserSession(context);
    await installUserExperienceFixtures(page);
    await page.setViewportSize({ width: 390, height: 844 });
    const ad = reviewListings[0]!;
    await page.goto(`/ads/${ad.seoSlug}-${ad.id}`);
    const trigger = page.getByRole("button", { name: "Boost", exact: true });
    await trigger.click();
    const panel = page.getByRole("dialog", { name: "Promote Listing" });
    const wallet = panel.getByRole("radio", { name: /Use Spotlight Credit/ });
    await expect(wallet).toBeChecked();
    const pack = panel.getByRole("radio", { name: /Spotlight Boost/ });
    await wallet.focus();
    await page.keyboard.down("ArrowDown");
    await expect(pack).toBeFocused();
    await page.keyboard.up("ArrowDown");
    await expect(pack).toBeChecked();
    await expect(panel.getByRole("button", { name: /Buy & Apply/ })).toBeEnabled();
    await panel.getByRole("radio", { name: /Spotlight Ad/ }).focus();
    await page.keyboard.down("ArrowRight");
    await expect(panel.getByRole("radio", { name: /Top Ad.*credit/i }).first()).toBeChecked();
    await page.keyboard.up("ArrowRight");
    const spotlight = panel.locator("label").filter({ hasText: "Spotlight Ad" });
    if (test.info().project.use.hasTouch) await spotlight.tap();
    else await spotlight.click();
    await expect(wallet).toBeChecked();
    await panel.evaluate(async el => {
        const animations = el.getAnimations({ subtree: true }).filter(a => a.effect?.getComputedTiming().endTime !== Infinity);
        await Promise.allSettled(animations.map(a => a.finished));
    });
    await expectNoAxeViolations(page, { include: ['[role="dialog"]'] });
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
});
