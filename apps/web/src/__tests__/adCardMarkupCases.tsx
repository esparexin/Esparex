import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { BusinessPublicProfile } from "@/components/business/BusinessPublicProfile";
import { normalizeBusiness } from "@/lib/api/user/businesses";
import { AdSchema } from "@esparex/contracts";
import { AdCardGrid } from "@/components/user/ad-card/AdCardGrid";
import { AdCardList } from "@/components/user/ad-card/AdCardList";
import { AdTitlePriceCard } from "@/components/user/listing-detail/AdTitlePriceCard";
import { ListingItem } from "@/components/user/shared/ListingItem";

export function registerMarkupTests() {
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

    it("gives a single populated category a heading without an empty Ads tab", () => {
      const business = normalizeBusiness({ name: "Repair Hub", status: "live" });
      if (!business) throw new Error("Expected normalized business");
      const part = AdSchema.parse({ ...mockAd, listingType: "spare_part", sellerId: mockAd.id,
        description: mockAd.title, images: [mockAd.image], createdAt: new Date().toISOString() });
      const html = renderToStaticMarkup(
        <BusinessPublicProfile business={business} ads={[]} services={[]} spareParts={[part]} />
      );
      expect(html).toContain('aria-labelledby="tab-spare-parts"');
      expect(html).toContain('id="tab-spare-parts"');
      expect(html).not.toContain('role="tablist"');
    });

    it("shows verified and business seller badges independently of the listing type", () => {
      const verified = { ...mockAd, verified: true };
      const business = { ...mockAd, isBusiness: true };
      expect(renderToStaticMarkup(<AdCardGrid ad={verified} />)).toContain('aria-label="Verified Seller"');
      expect(renderToStaticMarkup(<AdCardGrid ad={business} />)).toContain('aria-label="Business Seller"');
      expect(renderToStaticMarkup(<AdCardGrid ad={verified} showBusinessBadge={false} />)).not.toContain('Verified Seller');
    });

    it("keeps the listing type beside the price and the power-off warning visible", () => {
      const html = renderToStaticMarkup(<AdCardGrid ad={mockAd} />);
      expect(html).toMatch(/Price:[^>]+>[\s\S]*?>Device<\/span>/);
      expect(html).not.toContain('aria-label="Listing type: Device"');
      const offline = renderToStaticMarkup(<AdCardGrid ad={{ ...mockAd, title: "iPhone 13 - Power Off" }} />);
      expect(offline).toContain('aria-label="Condition: Power Off"');
      expect(offline).toContain(">OFF</span>");
    });

    it("retains the pending saved item control and accessible name", () => {
      const html = renderToStaticMarkup(<AdCardGrid ad={mockAd} isSaved savePending />);
      expect(html).toContain('aria-label="Remove from favorites"');
      expect(html).toContain('aria-disabled="true"');
      expect(html).toContain('aria-busy="true"');
    });

    const mockService = {
      ...mockAd,
      id: "507f1f77bcf86cd799439012",
      title: "Screen Replacement Service",
      priceMin: 1200,
      image: "https://example.com/repair.jpg",
      status: "live",
      listingType: "service",
      location: { display: "India", city: "Bangalore", state: "Karnataka" },
    };

    it.each([
      [0, undefined, undefined, "Contact for Quote"],
      [0, 0, 0, "Contact for Quote"],
      [1200, 1200, 1200, "₹1,200"],
      [1200, 1200, undefined, "₹1,200"],
      [0, 1200, undefined, "From ₹1,200"],
      [0, undefined, 1800, "Up to ₹1,800"],
      [0, 1200, 1800, "₹1,200 – ₹1,800"],
    ] as const)("keeps service price %s with bounds %s and %s consistent", (price, priceMin, priceMax, label) => {
      const ad = {
        ...mockService, price, priceMin, priceMax, diagnosticFee: 150, onsiteService: false, turnaroundTime: "Two hours",
        status: "live" as const, listingType: "service" as const,
        images: [mockService.image], description: mockService.title,
        sellerId: mockAd.id, createdAt: "2026-12-18T00:00:00Z",
      };
      for (const Card of [AdCardGrid, AdCardList]) {
        expect(renderToStaticMarkup(<Card ad={ad} />)).toContain(`aria-label="Price: ${label}"`);
      }
      const detail = renderToStaticMarkup(<AdTitlePriceCard ad={ad} categoryLabel="Service" />);
      expect(detail).toContain(`>${label}<`);
      expect(detail.match(/Diagnostic Fee/g)).toHaveLength(1);
      expect(detail).toContain("In-Shop Only");
      expect(detail).toContain("Two hours");
    });

    it("retains free pricing for zero-price devices", () => {
      expect(renderToStaticMarkup(<AdCardGrid ad={{ ...mockAd, price: 0 }} />)).toContain('aria-label="Price: Free"');
    });

    const mockSparePart = {
      ...mockAd,
      id: "507f1f77bcf86cd799439013",
      title: "OEM AMOLED Display Assembly",
      price: 4500,
      image: "https://example.com/screen.jpg",
      status: "live",
      listingType: "spare_part",
      location: { display: "India", city: "Mumbai", state: "Maharashtra" },
    };

    it("omits absent part facts and shows supplied model and power status", () => {
      const part = AdSchema.parse({ ...mockSparePart, sellerId: mockAd.id, description: mockSparePart.title,
        images: [mockSparePart.image], createdAt: "2026-12-18T00:00:00Z" });
      expect(renderToStaticMarkup(<AdTitlePriceCard ad={part} categoryLabel="Mobiles" />)).not.toContain("<dl");
      const detail = renderToStaticMarkup(<AdTitlePriceCard categoryLabel="Mobiles"
        ad={{ ...part, modelName: "iPhone 13", deviceCondition: "power_off" }} />);
      expect(detail).toContain("iPhone 13");
      expect(detail).toContain('aria-label="Condition: Power Off"');
      expect(detail).not.toContain("Service mode");
    });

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
      const html = renderToStaticMarkup(<AdCardGrid ad={mockService} />);
      expect(html).toContain(`/services/screen-replacement-service-${mockService.id}`);
      expect(html).toContain("after:inset-0");
    });

    it("renders AdCardGrid with canonical /spare-part-listings/ route for Spare Part cards", () => {
      const html = renderToStaticMarkup(<AdCardGrid ad={mockSparePart} />);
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
          thumbnail="/photos/phone.jpg"
          status="active"
          listingType="ad"
          priceLabel="₹35,000"
          editHref="/edit-ad/507f1f77bcf86cd799439011"
          detailHref={detailHref}
          onDelete={vi.fn()}
        />
      );

      expect(html).toContain("/_next/image?url=%2Fphotos%2Fphone.jpg");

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
}
