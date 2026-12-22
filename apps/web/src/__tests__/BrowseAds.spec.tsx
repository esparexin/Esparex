import { describe, expect, it } from "vitest";
import { BrowseAds } from "@/components/user/BrowseAds";
import { useBrowseAdsData } from "@/components/user/useBrowseAdsData";
import { useBrowseFilterPipeline, computeActiveFilterBadges } from "@/components/user/useBrowseFilterPipeline";
import { BrowseGridSkeleton } from "@/components/user/BrowseGridSkeleton";

describe("BrowseAds Architectural SSOT Components", () => {
  it("exports BrowseAds entry component function", () => {
    expect(typeof BrowseAds).toBe("function");
  });

  it("exports useBrowseAdsData data orchestration hook", () => {
    expect(typeof useBrowseAdsData).toBe("function");
  });

  it("exports useBrowseFilterPipeline filter hook", () => {
    expect(typeof useBrowseFilterPipeline).toBe("function");
  });

  it("exports BrowseGridSkeleton layout skeleton component", () => {
    expect(typeof BrowseGridSkeleton).toBe("function");
  });

  const base = { browseType: "all" as const, selectedCategory: "", categories: [] };

  it("groups the budget and clears only its two bounds", () => {
    const badges = computeActiveFilterBadges({
      ...base, browseType: "ad", minPrice: 5000, maxPrice: 20000, deviceCondition: "power_on",
    });
    expect(badges.map(badge => badge.label)).toEqual(["Devices", "₹5,000–₹20,000", "Powers On"]);
    expect(badges[1]?.clear).toStrictEqual({ minPrice: undefined, maxPrice: undefined });
  });

  it("keeps zero and one-sided budgets and masks unresolved catalog IDs", () => {
    const id = "507f1f77bcf86cd799439012";
    const badges = computeActiveFilterBadges({ ...base, minPrice: 0, brandId: id, modelId: id });
    expect(badges.map(badge => badge.label)).toEqual(["From ₹0", "Selected brand", "Selected model"]);
    expect(computeActiveFilterBadges({ ...base, maxPrice: 100000 })[0]?.label).toBe("Up to ₹1,00,000");
  });

  it("clears the dependent radius with a location but allows removing just the radius", () => {
    const [city, radius] = computeActiveFilterBadges({
      ...base, urlLocationId: "city", urlLocationLabel: "Pune", urlRadiusKm: 10,
    });
    expect(city?.clear).toStrictEqual({ locationId: undefined, location: undefined, radiusKm: undefined });
    expect(radius?.clear).toStrictEqual({ radiusKm: undefined });
  });
});
