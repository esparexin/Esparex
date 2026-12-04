import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AdCardGrid } from "@/components/user/ad-card/AdCardGrid";
import { AdCardList } from "@/components/user/ad-card/AdCardList";
import { buildPublicListingDetailRoute } from "@/lib/publicListingRoutes";
import { parseListingSlugParam, parseSlugIdParam } from "@/lib/slug";
import { ListingItem } from "@/components/user/shared/ListingItem";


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

  describe("3. DOM Structure & HTML5 Spec Compliance (Stretched Link Pattern)", () => {
    const mockAd = {
      id: "507f1f77bcf86cd799439011",
      title: "Apple iPhone 13 128GB Blue",
      price: 38000,
      image: "https://example.com/phone.jpg",
      status: "live",
      listingType: "ad",
      category: "Mobiles",
      time: "Today",
      location: { display: "Hyderabad, Telangana", city: "Hyderabad", state: "Telangana" },
    };

    const mockService = {
      id: "507f1f77bcf86cd799439012",
      title: "Screen Replacement Service",
      priceMin: 1200,
      image: "https://example.com/repair.jpg",
      status: "live",
      listingType: "service",
      location: { city: "Bangalore", state: "Karnataka" },
    };

    const mockSparePart = {
      id: "507f1f77bcf86cd799439013",
      title: "OEM AMOLED Display Assembly",
      price: 4500,
      image: "https://example.com/screen.jpg",
      status: "live",
      listingType: "spare_part",
      location: { city: "Mumbai", state: "Maharashtra" },
    };

    it("renders AdCardGrid with stretched link on title and correct route for Device Ads", () => {
      const html = renderToStaticMarkup(<AdCardGrid ad={mockAd} />);

      // Title link contains canonical route
      expect(html).toContain(`/ads/apple-iphone-13-128gb-blue-${mockAd.id}`);

      // Title link possesses the stretched-link CSS overlay utility classes
      expect(html).toContain("after:absolute");
      expect(html).toContain("after:inset-0");
      expect(html).toContain("after:z-10");

      const link = html.match(/<a\b[^>]*>[^<]*<\/a>/)?.[0];
      expect(link).toContain(mockAd.title);
      expect(link).not.toMatch(/aria-hidden|tabindex/i);
      expect(html).not.toContain('role="button"');
      expect(html).toMatch(/<\/a>[\s\S]*<button[^>]*aria-label="Add to favorites"/);

      // Favorite button exists and sits at higher z-index (z-20) above the stretched link
      expect(html).toContain("z-20");
    });

    it("renders AdCardGrid with canonical /services/ route for Service cards", () => {
      const html = renderToStaticMarkup(<AdCardGrid ad={mockService as any} />);
      expect(html).toContain(`/services/screen-replacement-service-${mockService.id}`);
      expect(html).toContain("after:inset-0");
    });

    it("renders AdCardGrid with canonical /spare-part-listings/ route for Spare Part cards", () => {
      const html = renderToStaticMarkup(<AdCardGrid ad={mockSparePart as any} />);
      expect(html).toContain(`/spare-part-listings/oem-amoled-display-assembly-${mockSparePart.id}`);
      expect(html).toContain("after:inset-0");
    });

    it("renders AdCardList with stretched link on title and z-20 on actions", () => {
      const html = renderToStaticMarkup(<AdCardList ad={mockAd} />);

      expect(html).toContain(`/ads/apple-iphone-13-128gb-blue-${mockAd.id}`);
      expect(html).toContain("after:inset-0");
      expect(html).toContain("after:z-10");
      // Favorite button in list view must be relative z-20 (not static)
      expect(html).toContain("relative z-20");
      expect(html).not.toContain('role="button"');
      expect(html).toMatch(/<\/a>[\s\S]*<button[^>]*aria-label="Add to favorites"/);
    });

    it("renders callback-driven listing navigation and favorites as separate buttons", () => {
      const html = renderToStaticMarkup(<AdCardGrid ad={mockAd} onClick={vi.fn()} />);

      expect(html).not.toContain("<a ");
      expect(html).toContain(`>${mockAd.title}</button>`);
      expect(html).toContain('aria-label="Add to favorites"');
      expect(html).not.toContain('role="button"');
    });
  });

  describe("4. Account Listing Item (ListingItem) Click Coverage", () => {
    it("renders ListingItem with stretched link on title and z-20 on actions", () => {
      const detailHref = "/ads/iphone-13-507f1f77bcf86cd799439011";

      const html = renderToStaticMarkup(
        <ListingItem
          title="iPhone 13"
          status="active"
          listingType="ad"
          priceLabel="₹35,000"
          editHref="/edit-ad/507f1f77bcf86cd799439011"
          detailHref={detailHref}
          onDelete={vi.fn()}
        />
      );

      // Entire row has relative group container
      expect(html).toContain("relative group");

      // Title link has stretched link overlay
      expect(html).toContain(detailHref);
      expect(html).toContain("after:absolute after:inset-0");
      expect(html).toContain("after:z-10");

      // Actions container has relative z-20 to sit above stretched link
      expect(html).toContain("relative z-20");
    });
  });
});
