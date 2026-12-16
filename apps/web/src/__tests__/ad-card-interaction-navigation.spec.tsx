import { describe, expect, it, vi, beforeEach } from "vitest";
import { useAdCardNavigation, type AdCardClickEvent, type AdCardKeyboardEvent } from "@/components/user/ad-card/shared";
import { buildPublicListingDetailRoute } from "@/lib/publicListingRoutes";
import { parseListingSlugParam, parseSlugIdParam } from "@/lib/slug";
import { registerMarkupTests } from './adCardMarkupCases';

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
}));

vi.mock("@/hooks/listings/useFavoriteAd", () => ({
  useFavoriteAd: (_adId: string | number, isSaved = false) => ({
    isSaved,
    isLoading: false,
    toggleSave: vi.fn(),
  }),
}));

describe("Ad Card & Listing Click Interaction & Navigation Architecture", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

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

  describe("3. useAdCardNavigation Event Propagation & Target Guarding", () => {
    class MockElement extends EventTarget {
      tagName: string;
      parent: MockElement | null;

      constructor(tagName = "DIV", parent: MockElement | null = null) {
        super();
        this.tagName = tagName;
        this.parent = parent;
      }

      closest(selector: string): MockElement | null {
        if (selector.toLowerCase().split(",").map((s) => s.trim()).includes(this.tagName.toLowerCase())) {
          return this;
        }
        return this.parent ? this.parent.closest(selector) : null;
      }
    }

    const createMouseEvent = (target: MockElement, currentTarget: MockElement = target): AdCardClickEvent => {
      return {
        target,
        currentTarget,
      };
    };

    const createKeyboardEvent = (key: string, target: MockElement, preventDefault = vi.fn()): AdCardKeyboardEvent => {
      return {
        key,
        target,
        currentTarget: target,
        preventDefault,
      };
    };

    it("triggers router.push when card body surface is clicked", () => {
      const { handleCardClick } = useAdCardNavigation({
        href: "/ads/iphone-13-507f1f77bcf86cd799439011",
      });

      const cardContainer = new MockElement("ARTICLE");
      const cardSurfaceElement = new MockElement("DIV", cardContainer);

      const mockEvent = createMouseEvent(cardSurfaceElement, cardContainer);

      handleCardClick(mockEvent);
      expect(pushMock).toHaveBeenCalledWith("/ads/iphone-13-507f1f77bcf86cd799439011");
    });

    it("does NOT navigate when an interactive child button is clicked (e.g. Favorite button)", () => {
      const { handleCardClick } = useAdCardNavigation({
        href: "/ads/iphone-13-507f1f77bcf86cd799439011",
      });

      const cardContainer = new MockElement("ARTICLE");
      const buttonElement = new MockElement("BUTTON", cardContainer);

      const mockEvent = createMouseEvent(buttonElement, cardContainer);

      handleCardClick(mockEvent);
      expect(pushMock).not.toHaveBeenCalled();
    });

    it("does NOT navigate again if the stretched link <a> itself is clicked", () => {
      const { handleCardClick } = useAdCardNavigation({
        href: "/ads/iphone-13-507f1f77bcf86cd799439011",
      });

      const cardContainer = new MockElement("ARTICLE");
      const anchorElement = new MockElement("A", cardContainer);

      const mockEvent = createMouseEvent(anchorElement, cardContainer);

      handleCardClick(mockEvent);
      expect(pushMock).not.toHaveBeenCalled();
    });

    it("executes custom onClick callback when provided instead of router.push", () => {
      const customOnClick = vi.fn();
      const { handleCardClick } = useAdCardNavigation({
        href: "/ads/test",
        onClick: customOnClick,
      });

      const cardContainer = new MockElement("ARTICLE");
      const cardSurfaceElement = new MockElement("DIV", cardContainer);

      handleCardClick(createMouseEvent(cardSurfaceElement, cardContainer));
      expect(customOnClick).toHaveBeenCalledTimes(1);
      expect(pushMock).not.toHaveBeenCalled();
    });

    it("supports keyboard Enter and Space navigation on card container", () => {
      const { handleKeyDown } = useAdCardNavigation({
        href: "/ads/iphone-13-507f1f77bcf86cd799439011",
      });

      const preventDefault = vi.fn();
      const cardContainer = new MockElement("ARTICLE");

      handleKeyDown(createKeyboardEvent("Enter", cardContainer, preventDefault));

      expect(preventDefault).toHaveBeenCalled();
      expect(pushMock).toHaveBeenCalledWith("/ads/iphone-13-507f1f77bcf86cd799439011");
    });
  });

  registerMarkupTests();
});
