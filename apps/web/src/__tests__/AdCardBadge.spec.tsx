import type { UiAd } from "@/lib/mappers";
import { describe, expect, it } from "vitest";
import { resolveListingTypeBadge, resolveListingTypeValue } from "@/lib/listings/listingPresentation";
import { ListingTypeBadge, shouldDisplayCategoryBadge, isSpotlightAd, resolveDeviceCondition } from "@/components/user/ad-card/shared";
import { AdCardGrid } from "@/components/user/ad-card/AdCardGrid";
import { AdCardList } from "@/components/user/ad-card/AdCardList";

describe("ListingTypeBadge & Listing Type SSOT Resolution", () => {
  it("exports ListingTypeBadge, AdCardGrid, and AdCardList components", () => {
    expect(typeof ListingTypeBadge).toBe("function");
    expect(typeof AdCardGrid).toBe("object"); // memoized React component
    expect(typeof AdCardList).toBe("object"); // memoized React component
  });

  it("resolves General Device Ad badge correctly with canonical label 'Device'", () => {
    const badge = resolveListingTypeBadge({ listingType: "ad" });
    expect(badge).toEqual({
      type: "ad",
      label: "Device",
      icon: "device",
      className: "bg-blue-50 text-blue-700 border-blue-200",
    });
  });

  it("resolves Repair Service badge correctly with canonical label 'Service'", () => {
    const badge = resolveListingTypeBadge({ listingType: "service" });
    expect(badge).toEqual({
      type: "service",
      label: "Service",
      icon: "wrench",
      className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    });
  });

  it("resolves Hardware Spare Part badge correctly with canonical label 'Parts'", () => {
    const badge = resolveListingTypeBadge({ listingType: "spare_part" });
    expect(badge).toEqual({
      type: "spare_part",
      label: "Parts",
      icon: "cpu",
      className: "bg-primary/10 text-foreground border-primary/30",
    });
  });

  it("returns no badge for missing or undefined listingType (never defaults to Device)", () => {
    expect(resolveListingTypeValue(undefined)).toBeUndefined();
    expect(resolveListingTypeValue(null)).toBeUndefined();
    expect(resolveListingTypeValue({ listingType: undefined })).toBeUndefined();
    expect(resolveListingTypeValue({ listingType: "unknown_type" })).toBeUndefined();

    expect(resolveListingTypeBadge({})).toBeNull();
    expect(resolveListingTypeBadge(undefined)).toBeNull();
    expect(resolveListingTypeBadge({ listingType: "unknown_type" })).toBeNull();
  });

  describe("shouldDisplayCategoryBadge (Duplicate Badge Prevention)", () => {
    const cardDefaults = { price: 0, currency: "INR", location: "Hyderabad" } satisfies Pick<UiAd, "price" | "currency" | "location">;

    it("suppresses duplicate category badge when label matches service listing type", () => {
      const serviceAd: UiAd = { ...cardDefaults, id: "1", title: "Glass Repair", listingType: "service" };
      expect(shouldDisplayCategoryBadge("Service", serviceAd)).toBe(false);
      expect(shouldDisplayCategoryBadge("Services", serviceAd)).toBe(false);
      expect(shouldDisplayCategoryBadge("service", serviceAd)).toBe(false);
      expect(shouldDisplayCategoryBadge("Repair Services", serviceAd)).toBe(false);
    });

    it("suppresses duplicate category badge when label matches spare parts listing type", () => {
      const partAd: UiAd = { ...cardDefaults, id: "2", title: "Display Panel", listingType: "spare_part" };
      expect(shouldDisplayCategoryBadge("Parts", partAd)).toBe(false);
      expect(shouldDisplayCategoryBadge("Spare Part", partAd)).toBe(false);
      expect(shouldDisplayCategoryBadge("Spare Parts", partAd)).toBe(false);
      expect(shouldDisplayCategoryBadge("spare_part", partAd)).toBe(false);
    });

    it("suppresses generic fallbacks and empty category labels", () => {
      const adItem: UiAd = { ...cardDefaults, id: "3", title: "iPhone 13", listingType: "ad" };
      expect(shouldDisplayCategoryBadge("General", adItem)).toBe(false);
      expect(shouldDisplayCategoryBadge("Category", adItem)).toBe(false);
      expect(shouldDisplayCategoryBadge("Device", adItem)).toBe(false);
      expect(shouldDisplayCategoryBadge("Devices", adItem)).toBe(false);
      expect(shouldDisplayCategoryBadge("Ad", adItem)).toBe(false);
      expect(shouldDisplayCategoryBadge("Ads", adItem)).toBe(false);
      expect(shouldDisplayCategoryBadge("", adItem)).toBe(false);
      expect(shouldDisplayCategoryBadge(null, adItem)).toBe(false);
      expect(shouldDisplayCategoryBadge(undefined, adItem)).toBe(false);
    });

    it("preserves distinct, non-duplicate subcategories", () => {
      const serviceAd: UiAd = { ...cardDefaults, id: "4", title: "Glass Repair", listingType: "service" };
      expect(shouldDisplayCategoryBadge("Screen Replacement", serviceAd)).toBe(true);

      const deviceAd: UiAd = { ...cardDefaults, id: "5", title: "Pixel 7 Pro", listingType: "ad" };
      expect(shouldDisplayCategoryBadge("Smartphones", deviceAd)).toBe(true);
    });
  });

  const listing = { id: "a1", title: "Phone", price: 100, currency: "INR", location: "Hyderabad" };
  it.each([
    ["2000-01-01T00:00:00Z", true, false],
    ["2999-01-01T00:00:00Z", false, true],
    ["invalid", true, false],
    [undefined, true, true],
  ] as const)("prioritizes spotlight expiry %s over a legacy flag", (spotlightExpiresAt, isSpotlight, expected) => {
    const ad = { ...listing, spotlightExpiresAt, isSpotlight };
    expect(isSpotlightAd(ad)).toBe(expected);
    expect(isSpotlightAd({ ...ad, status: "sold" })).toBe(false);
  });

  it("resolves untyped devices without adding condition labels to services", () => {
    const device: UiAd = { ...listing, deviceCondition: "power_on" };
    expect(resolveDeviceCondition(device)).toBe("power_on");
    expect(resolveDeviceCondition({ ...listing, title: "Tablet (Power On)" })).toBe("power_on");
    expect(resolveDeviceCondition({ ...listing, listingType: "service" })).toBeUndefined();
  });
});
