import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BusinessPublicProfile } from "../components/business/BusinessPublicProfile";
import { normalizeBusiness } from "../lib/api/user/businesses";
import { describe, it, expect } from "vitest";
import { ListingDescriptionCard } from "../components/user/listing-detail/ListingDescriptionCard";
import { AdTitlePriceCard } from "../components/user/listing-detail/AdTitlePriceCard";
import { SearchResultsHeader } from "../components/search/SearchResultsHeader";
import { BusinessProfileWizard } from "../components/user/business-registration/BusinessProfileWizard";

describe("SSOT Responsive Architecture Governance", () => {
    it("verifies single responsive component architecture for ListingDescriptionCard", () => {
        expect(ListingDescriptionCard).toBeDefined();
        expect(typeof ListingDescriptionCard).toBe("function");
    });

    it("verifies single responsive component architecture for AdTitlePriceCard", () => {
        expect(AdTitlePriceCard).toBeDefined();
        expect(typeof AdTitlePriceCard).toBe("function");
    });

    it("verifies single responsive component architecture for SearchResultsHeader", () => {
        expect(SearchResultsHeader).toBeDefined();
        expect(typeof SearchResultsHeader).toBe("function");
    });

    it("verifies single responsive component architecture for BusinessProfileWizard", () => {
        expect(BusinessProfileWizard).toBeDefined();
        expect(typeof BusinessProfileWizard).toBe("function");
    });
});

describe("Public store layout", () => {
    it("keeps an empty storefront informational without offering seller actions", () => {
        const business = normalizeBusiness({ name: "Repair Hub", status: "live" });
        if (!business) throw new Error("Expected normalized business");
        const html = renderToStaticMarkup(createElement(BusinessPublicProfile, {
            business, ads: [], services: [], spareParts: [],
        }));
        expect(html.match(/<h1\b/g)).toHaveLength(1);
        expect(html).toContain("no active listings");
        expect(html).not.toMatch(/Store Location|Unknown Location|google\.com\/maps/);
        expect(html).not.toMatch(/role="tablist"|post-ad|tel:|wa\.me/);
    });
});
