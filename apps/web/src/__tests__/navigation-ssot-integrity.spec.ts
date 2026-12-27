import { getPageRoute, isProtectedPath } from "@/lib/routeUtils";
import { describe, expect, it } from "vitest";
import { PROFILE_TAB_ITEMS, getNavigationItems, type ProfileTabValue, resolveBottomNavActiveTab } from "@/config/navigation";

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

  it("correctly resolves primary tabs in resolveBottomNavActiveTab", () => {
    const primaryTabs: ProfileTabValue[] = ["personal", "mylistings", "messages", "smartalerts"];
    primaryTabs.forEach((tab) => {
      expect(resolveBottomNavActiveTab(tab)).toBe(tab);
    });
  });

  it("maps secondary tabs to 'more' in resolveBottomNavActiveTab", () => {
    const secondaryTabs: ProfileTabValue[] = ["purchases", "plans", "buyplans", "saved", "settings", "business"];
    secondaryTabs.forEach((tab) => {
      expect(resolveBottomNavActiveTab(tab)).toBe("more");
    });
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
