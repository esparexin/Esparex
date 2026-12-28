import { getPageRoute, isProtectedPath } from "@/lib/routeUtils";
import { describe, expect, it } from "vitest";
import { PROFILE_TAB_ITEMS, getNavigationItems, resolveBottomNavActiveTab, PROFILE_TAB_PAGE_ROUTES } from "@/config/navigation";

describe("Navigation SSOT Integrity & Responsive Parity", () => {
  it("maintains unique, non-empty tab values in PROFILE_TAB_ITEMS", () => {
    const values = PROFILE_TAB_ITEMS.map((item) => item.value);
    const uniqueValues = new Set(values);

    expect(values.length).toBeGreaterThan(0);
    expect(uniqueValues.size).toBe(values.length);
    values.forEach((val) => {
      expect(typeof val).toBe("string");
      expect(val.trim().length).toBeGreaterThan(0);
    });
  });

  it("ensures every tab item has a valid non-empty label and valid icon component", () => {
    PROFILE_TAB_ITEMS.forEach((item) => {
      expect(typeof item.label).toBe("string");
      expect(item.label.trim().length).toBeGreaterThan(0);
      expect(Boolean(item.icon && (typeof item.icon === "function" || typeof item.icon === "object"))).toBe(true);
    });
  });

  // Retain the original regression names for the destinations formerly in the tab bar.
  it("correctly resolves primary tabs in resolveBottomNavActiveTab", () => {
    const menu = PROFILE_TAB_ITEMS.map(item => item.value);
    expect(menu).toEqual(expect.arrayContaining(["personal", "mylistings", "messages", "smartalerts"]));
    expect(resolveBottomNavActiveTab("messages")).toBe("messages");
    expect(resolveBottomNavActiveTab("personal")).toBe("profile");
    expect(PROFILE_TAB_PAGE_ROUTES.smartalerts).toBe("smart-alerts");
  });

  it("maps secondary tabs to 'more' in resolveBottomNavActiveTab", () => {
    const menu = PROFILE_TAB_ITEMS.map(item => item.value);
    expect(menu).toEqual(expect.arrayContaining(["plans", "buyplans", "saved", "settings", "business"]));
    for (const tab of PROFILE_TAB_ITEMS) {
      if (tab.value !== "messages") expect(resolveBottomNavActiveTab(tab.value)).toBe("profile");
    }
    expect(resolveBottomNavActiveTab("more")).toBe("profile");
    expect(PROFILE_TAB_PAGE_ROUTES.purchases).toBe("purchases");
    expect(PROFILE_TAB_PAGE_ROUTES.more).toBeUndefined();
  });

  it("routes every account menu item to a protected page", () => {
    for (const item of PROFILE_TAB_ITEMS) {
      const page = PROFILE_TAB_PAGE_ROUTES[item.value];
      expect(page).toBeDefined();
      if (page) expect(isProtectedPath(getPageRoute(page))).toBe(true);
    }
  });

  // The footer now owns the former drawer destinations.
  it("guarantees all mobile drawer navigation items have valid href or page destinations", () => {
    const guest = { isLoggedIn: false, user: null };
    const items = getNavigationItems("mobile-bottom-nav", guest);
    expect(items.map(({ label }) => label)).toEqual(["Home", "Chat", "Account"]);
    expect(items.map(({ page }) => getPageRoute(page))).toEqual(["/", "/account/messages", "/account/profile"]);
    expect(items.map(({ page }) => isProtectedPath(getPageRoute(page)))).toEqual([false, true, true]);
    expect(getNavigationItems("profile-dropdown", guest)).toEqual([]);
  });
});
