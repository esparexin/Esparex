import type { HomeAdsPayload } from "@esparex/contracts";
import { expect, type Locator, type BrowserContext, type Page, type Route } from "@playwright/test";

export const SMOKE_FRONTEND_BASE_URL = process.env.SMOKE_FRONTEND_URL || "http://localhost:3000";

export const SMOKE_API_BASE_URL = process.env.SMOKE_API_BASE_URL || "http://localhost:5001/api/v1";

export const smokeUser = {
  id: "64b0000000000000000000aa",
  mobile: "9030787819",
  role: "user",
  name: "Smoke Test User",
  email: "smoke@example.com",
  isPhoneVerified: true,
  businessStatus: "pending",
  createdAt: "2024-01-01T00:00:00.000Z",
  locationId: "64b0000000000000000000bb",
  location: {
    id: "64b0000000000000000000bb",
    locationId: "64b0000000000000000000bb",
    city: "Hyderabad",
    state: "Telangana",
    country: "India",
    display: "Hyderabad, Telangana",
    name: "Hyderabad",
    coordinates: {
      type: "Point",
      coordinates: [78.4867, 17.385],
    },
  },
};

export const smokePostingBalance = { totalRemaining: 3, freeLimit: 8, freeUsed: 7, freeRemaining: 1, paidCredits: 2 };

export const smokeLocation = {
  formattedAddress: "Hyderabad, Telangana",
  city: "Hyderabad",
  state: "Telangana",
  country: "India",
  source: "manual",
  id: "64b0000000000000000000bb",
  locationId: "64b0000000000000000000bb",
  name: "Hyderabad",
  display: "Hyderabad, Telangana",
  coordinates: {
    type: "Point",
    coordinates: [78.4867, 17.385],
  },
};

export const envelope = <T>(data: T) => ({ success: true, data });

export const savedAdsPage = (data: readonly unknown[], page = 1, total = data.length, limit = Math.max(1, data.length)) =>
  ({ ...envelope(data), pagination: { page, total, limit, hasMore: page * limit < total } });

export async function fulfillJson(route: Route, payload: unknown, status = 200) {
  await route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(payload),
  });
}

export async function seedAuthenticatedUserSession(
  context: BrowserContext,
  token = "fake-smoke-token"
) {
  const expires = Math.floor(Date.now() / 1000) + 60 * 60;

  await context.addInitScript((location) => {
    window.localStorage.setItem("esparex_auth_session", "1");
    window.localStorage.setItem("esparex_user_session", "1");
    window.localStorage.setItem("esparex_cookie_consent", "accepted");
    window.localStorage.setItem("esparex_location_prompt_dismissed", "true");
    window.localStorage.setItem(
      "esparex_location",
      JSON.stringify({ ...location, detectedAt: Date.now() })
    );
  }, smokeLocation);

  await context.addCookies([
    {
      name: "esparex_auth",
      value: token,
      domain: "localhost",
      path: "/",
      httpOnly: true,
      secure: false,
      sameSite: "Lax",
      expires,
    },
    {
      name: "esparex_auth",
      value: token,
      domain: "127.0.0.1",
      path: "/",
      httpOnly: true,
      secure: false,
      sameSite: "Lax",
      expires,
    },
  ]);
}

export async function installEmptyHomeFeed(page: Page) {
  const empty: HomeAdsPayload = { ads: [], hasMore: false, nextCursor: null };
  await page.route(/\/api\/v1\/listings\/home\/?(\?.*)?$/, route => fulfillJson(route, envelope(empty)));
}

export async function installAuthenticatedUserApiMocks(page: Page) {
  await page.route("**/**/api/v1/health**", (route) =>
    fulfillJson(route, { success: true, status: "ok", mode: "smoke" })
  );

  await page.route("**/**/api/v1/csrf-token**", (route) =>
    fulfillJson(route, { csrfToken: "mock-csrf-token-for-smoke" })
  );

  await page.route("**/**/api/v1/auth/csrf**", (route) =>
    fulfillJson(route, { csrfToken: "mock-csrf-token-for-smoke" })
  );

  await page.route("**/**/api/v1/auth/me**", (route) =>
    fulfillJson(route, { success: true, user: smokeUser })
  );

  await page.route("**/**/api/v1/users/me**", (route) =>
    fulfillJson(route, envelope(smokeUser))
  );

  await page.route("**/**/api/v1/users/me/posting-balance**", (route) =>
    fulfillJson(
      route,
      envelope(smokePostingBalance)
    )
  );

  await page.route("**/**/api/v1/users/saved-ads**", route => fulfillJson(route, savedAdsPage([])));

  await page.route("**/**/api/v1/notifications**", (route) =>
    fulfillJson(route, envelope([]))
  );

  await page.route("**/**/api/v1/auth/logout**", (route) =>
    fulfillJson(route, { success: true })
  );

  await page.route("**/**/api/v1/catalog/categories**", (route) =>
    fulfillJson(route, envelope([]))
  );

  await page.route("**/**/api/v1/listings**", (route) =>
    fulfillJson(route, envelope({ items: [], total: 0, page: 1, limit: 20 }))
  );

  // Playwright dispatches the last matching route first.
  await installEmptyHomeFeed(page);

  await page.route("**/**/api/v1/locations/states**", route => fulfillJson(route, envelope([])));

  await page.route("**/**/api/v1/locations/log-event**", (route) =>
    fulfillJson(route, { success: true })
  );

  await page.route("**/**/api/v1/catalog/brands**", (route) =>
    fulfillJson(route, envelope([]))
  );

  await page.route("**/**/api/v1/catalog/models**", (route) =>
    fulfillJson(route, envelope([]))
  );

  await page.route("**/**/api/v1/catalog/spare-parts**", (route) =>
    fulfillJson(route, envelope([]))
  );

  await page.route("**/**/api/v1/catalog/screen-sizes**", (route) =>
    fulfillJson(route, envelope([]))
  );

  await page.route("**/**/api/v1/catalog/service-types**", (route) =>
    fulfillJson(route, envelope([]))
  );

  await page.route("**/**/api/v1/analytics/post-ad-event**", (route) =>
    fulfillJson(route, { success: true })
  );

  await page.route("**/**/api/v1/locations/config**", (route) =>
    fulfillJson(route, envelope({}))
  );

  const available = { allowed: true, reason: "OK", action: "POST", limit: 8, used: 7, remaining: 1, paidCredits: 2 };
  await page.route("**/**/api/v1/entitlements/posting**", (route) =>
    fulfillJson(route, envelope({ ads: available, services: available, spareParts: available, smartAlerts: available }))
  );
  await installPlacementMock(page);
}

export async function installPlacementMock(page: Page) {
  await page.route("**/**/api/v1/monetization/resolve**", (route) =>
    fulfillJson(route, envelope([]))
  );
}

// Model a Safari toolbar change independently of the fixed CSS containing block.
export async function simulateKeyboardPan(page: Page, geometry = { height: 360, offsetTop: 125, toolbar: 54 }) {
  await page.evaluate(({ height, offsetTop, toolbar }) => {
    const viewport = window.visualViewport!;
    Object.defineProperty(window, "innerHeight", { configurable: true, value: document.documentElement.clientHeight + toolbar });
    Object.defineProperties(viewport, {
      height: { configurable: true, value: height },
      offsetTop: { configurable: true, value: offsetTop },
    });
    viewport.dispatchEvent(new Event("resize"));
  }, geometry);
}

export function sheetMeetsKeyboard(element: Element) {
  const { top, bottom } = element.getBoundingClientRect();
  const viewport = window.visualViewport!;
  return top >= viewport.offsetTop && Math.abs(bottom - viewport.offsetTop - viewport.height) <= 1;
}

export async function rotateWithKeyboard(page: Page) {
  await page.setViewportSize({ width: 844, height: 390 });
  await simulateKeyboardPan(page, { height: 194, offsetTop: 0, toolbar: 0 });
}

export async function expectKeyboardAccess(page: Page, controls: Locator[]) {
    await simulateKeyboardPan(page, { height: 345, offsetTop: 100, toolbar: 54 });
    await expect(page.locator('html')).toHaveAttribute('data-keyboard-open', 'true');
    for (const control of controls) {
      await expect.poll(() => control.evaluate(el => {
        const { top, bottom } = el.getBoundingClientRect();
        const viewport = window.visualViewport!;
        return top >= viewport.offsetTop && bottom <= viewport.offsetTop + viewport.height;
      })).toBe(true);
    }
}

export async function expectKeyboardCoverage(sheet: Locator) {
    await expect.poll(() => sheet.evaluate(el => {
        const viewport = window.visualViewport!;
        const toolbarY = viewport.offsetTop + viewport.height + 1;
        return el.getBoundingClientRect().bottom >= document.documentElement.clientHeight &&
            el.contains(document.elementFromPoint(document.documentElement.clientWidth / 2, toolbarY));
    })).toBe(true);
    await expect.poll(() => sheet.locator(".location-panel").evaluate(sheetMeetsKeyboard)).toBe(true);
}
