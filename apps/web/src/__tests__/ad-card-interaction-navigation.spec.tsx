import { registerMarkupTests } from './adCardMarkupCases';
import { describe, expect, it, vi } from "vitest";
import { buildPublicListingDetailRoute } from "@/lib/publicListingRoutes";
import { parseListingSlugParam, parseSlugIdParam } from "@/lib/slug";


vi.mock("@/hooks/listings/useFavoriteAd", () => ({
  useFavoriteAd: (_adId: string | number, isSaved = false) => ({
    isSaved,
    isLoading: false,
    toggleSave: vi.fn(),
  }),
}));

describe("Ad Card & Listing Click Interaction & Navigation Architecture", () => {
  describe("1. Canonical Route Generation SSOT", () => {
    it("generates correct public routes for device ads, services, and spare parts", () => {
      const hexId = "507f1f77bcf86cd799439011";

      const deviceRoute = buildPublicListingDetailRoute({
        id: hexId,
        listingType: "ad",
        title: "Apple iPhone 13 128GB",
      });
      expect(deviceRoute).toBe(`/ads/apple-iphone-13-128gb-${hexId}`);

      const serviceRoute = buildPublicListingDetailRoute({
        id: hexId,
        listingType: "service",
        title: "Mobile Screen Repair",
      });
      expect(serviceRoute).toBe(`/services/mobile-screen-repair-${hexId}`);

      const sparePartRoute = buildPublicListingDetailRoute({
        id: hexId,
        listingType: "spare_part",
        title: "OLED Display Panel",
      });
      expect(sparePartRoute).toBe(`/spare-part-listings/oled-display-panel-${hexId}`);
    });

    it("normalizes uppercase and hyphenated listingType variants correctly", () => {
      const hexId = "507f1f77bcf86cd799439012";

      expect(buildPublicListingDetailRoute({ id: hexId, listingType: "SERVICE" })).toContain("/services/");
      expect(buildPublicListingDetailRoute({ id: hexId, listingType: "services" })).toContain("/services/");
      expect(buildPublicListingDetailRoute({ id: hexId, listingType: "SPARE_PART" })).toContain("/spare-part-listings/");
      expect(buildPublicListingDetailRoute({ id: hexId, listingType: "spare-part" })).toContain("/spare-part-listings/");
      expect(buildPublicListingDetailRoute({ id: hexId, listingType: "spare_parts" })).toContain("/spare-part-listings/");
      expect(buildPublicListingDetailRoute({ id: hexId, listingType: undefined })).toContain("/ads/");
    });
  });

  describe("2. Server-Side Slug & ID Parameter Parsing", () => {
    it("extracts 24-hex ObjectId accurately from canonical slug-id strings", () => {
      const hexId = "507f1f77bcf86cd799439011";
      const { id, slug } = parseListingSlugParam(`apple-iphone-13-128gb-${hexId}`);
      expect(id).toBe(hexId);
      expect(slug).toBe("apple-iphone-13-128gb");
    });

    it("extracts numeric IDs accurately from canonical slug-id strings without 404 failure", () => {
      const { id, slug } = parseListingSlugParam("custom-device-listing-98765");
      expect(id).toBe("98765");
      expect(slug).toBe("custom-device-listing");
    });

    it("parses raw 24-character ObjectId directly", () => {
      const hexId = "507f1f77bcf86cd799439011";
      const { id, slug } = parseListingSlugParam(hexId);
      expect(id).toBe(hexId);
      expect(slug).toBe("");
    });

    it("preserves category slugs without falsely splitting English hyphenated words as IDs", () => {
      const parsed = parseSlugIdParam("smart-phones");
      expect(parsed.id).toBe("");
      expect(parsed.slug).toBe("smart-phones");
      expect(parsed.identifier).toBe("smart-phones");
    });
  });

  registerMarkupTests();
});
