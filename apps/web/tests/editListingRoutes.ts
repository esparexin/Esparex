import { Page } from "@playwright/test";
import { HTTP, interceptListingDetail } from "./helpers/listingInterceptors";
import { savedAdsPage } from './fixtures/authenticatedUserSession';
import { envelope, mockUser, mockListingId, mockListing, mockCatalogData, mockCategoryId } from './editListingFixtures';

// -------------------------------------------------------------------------
// Setup — runs before every test
// -------------------------------------------------------------------------
export async function installEditRoutes({ page }: { page: Page }) {
    // Inject auth cookie so the Next.js private layout reads initialHasAuthCookie: true
    await page.context().addCookies([
        { name: "esparex_auth", value: "fake-token-for-test", url: "http://localhost:3000" },
        { name: "esparex_auth", value: "fake-token-for-test", url: "http://127.0.0.1:3000" },
    ]);

    // Signal to AuthContext that a valid session exists
    await page.addInitScript(() => {
        localStorage.setItem("esparex_user_session", "1");
    });

    // ── API mocks ──────────────────────────────────────────────────────────
    // Health gate — must succeed so apiClient.checkHealth() unblocks the AuthContext
    await page.route(/\/api\/v1\/health/, (route) =>
        route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({ success: true, status: "ok", mode: "live" }),
        })
    );

    // CSRF token (required for state-changing PUT/POST requests)
    await page.route(/\/api\/v1\/csrf-token/, (route) =>
        route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({ csrfToken: "mock-csrf-token-for-test" }),
        })
    );
    await page.route(/\/api\/v1\/auth\/csrf/, (route) =>
        route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({ csrfToken: "mock-csrf-token-for-test" }),
        })
    );

    // Current user
    await page.route(/\/api\/v1\/users\/me/, (route) =>
        route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify(envelope(mockUser)),
        })
    );

    // Saved ads (background fetch — must not 404)
    await page.route(/\/api\/v1\/users\/saved-ads/, (route) =>
        route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify(savedAdsPage([])),
        })
    );

    // Listing detail (GET only; PATCH is handled by the edit endpoint below)
    await interceptListingDetail(page, mockListingId, mockListing);

    // ── Catalog endpoints ──────────────────────────────────────────────────
    await page.route(/\/api\/v1\/catalog\/categories(\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify(envelope(mockCatalogData.categories)),
        })
    );

    await page.route(/\/api\/v1\/catalog\/brands(\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify(envelope(mockCatalogData.brands)),
        })
    );

    await page.route(/\/api\/v1\/catalog\/models(\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify(envelope(mockCatalogData.models)),
        })
    );

    await page.route(new RegExp(`/api/v1/catalog/categories/${mockCategoryId}/schema`), (route) =>
        route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify(envelope(mockCatalogData.categorySchema)),
        })
    );

    await page.route(/\/api\/v1\/catalog\/spare-parts(\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify(envelope([])),
        })
    );

    // ── Default edit endpoint (individual tests may override) ──────────────
    // Returns "pending" for sensitive changes, "live" for non-sensitive ones.
    await page.route(new RegExp(`/api/v1/listings/${mockListingId}/edit`), async (route) => {
        if (route.request().method() === HTTP.PATCH) {
            const payload = JSON.parse(route.request().postData() ?? "{}");
            const isSensitive =
                payload.title       !== mockListing.title ||
                payload.description !== mockListing.description ||
                payload.price       !== mockListing.price ||
                JSON.stringify(payload.images) !== JSON.stringify(mockListing.images);

            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify(envelope({
                    ...mockListing, ...payload, status: isSensitive ? "pending" : "live",
                })),
            });
        } else {
            route.fallback();
        }
    });

    // Image upload (flat response — not wrapped in the standard envelope)
    await page.route(/\/api\/upload\/ad-image/, (route) =>
        route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
                success: true,
                url: "https://esparex.s3.amazonaws.com/mock-uploaded-image.jpg",
            }),
        })
    );

    // Entitlements & Notifications mocks (prevents background 500s during edit session)
    await page.route(/\/api\/v1\/entitlements/, (route) =>
        route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify(envelope({ allowed: true, quota: 10, remaining: 10 })),
        })
    );
    await page.route(/\/api\/v1\/notifications/, (route) =>
        route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify(envelope([])),
        })
    );

    // Analytics & Location telemetry mocks
    await page.route(/\/api\/v1\/locations\/log-event/, (route) =>
        route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({ success: true }),
        })
    );
    await page.route(/\/api\/v1\/analytics/, (route) =>
        route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({ success: true }),
        })
    );
}
