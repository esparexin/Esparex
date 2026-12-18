import { describe, expect, it } from "vitest";
import { sanitiseSlug, buildSitemapApiUrl, formatSitemapDate, isValidSitemapUrl } from "@/app/sitemap";

export function registerSitemapHelpers() {
    describe("1. sanitiseSlug", () => {
        it("strips parentheses and characters invalid in RFC 3986 URL paths", () => {
            expect(sanitiseSlug("iPhone 13 (Pro) Max")).toBe("iphone-13-pro-max");
            expect(sanitiseSlug("Samsung Galaxy S22+ (Ultra)")).toBe("samsung-galaxy-s22-ultra");
            expect(sanitiseSlug("Screen & Battery (Original)")).toBe("screen-battery-original");
        });

        it("collapses multiple dashes and strips leading/trailing dashes", () => {
            expect(sanitiseSlug("--bad---slug--")).toBe("bad-slug");
            expect(sanitiseSlug("")).toBe("");
        });
    });

    describe("2. buildSitemapApiUrl & Query Parameter Safety (BUG-1)", () => {
        it.each(["", "/", "/api/v1", "/api/v1/"])("uses one API prefix for internal origin suffix '%s'", suffix => {
            const url = buildSitemapApiUrl("http://127.0.0.1:5001" + suffix, "/listings");
            expect(new URL(url).pathname).toBe("/api/v1/listings");
        });

        it("constructs API URLs with proper query params and never produces double '?'", () => {
            const url = buildSitemapApiUrl("https://api.esparex.in/api/v1", "listings", {
                listingType: "ad",
                status: "live",
            });

            expect(url).not.toContain("??");
            expect(url).not.toContain("?listingType=ad?limit");
            expect(url.split("?").length).toBe(2);

            const parsed = new URL(url);
            expect(parsed.searchParams.get("listingType")).toBe("ad");
            expect(parsed.searchParams.get("status")).toBe("live");
            expect(parsed.searchParams.get("limit")).toBe("100");
            expect(parsed.searchParams.get("page")).toBe("1");
        });

        it("handles trailing and leading slashes safely", () => {
            const url = buildSitemapApiUrl("https://api.esparex.in/api/v1/", "/businesses", {});
            expect(url).toContain("https://api.esparex.in/api/v1/businesses?");
            expect(url).not.toContain("v1//businesses");
            const parsed = new URL(url);
            expect(parsed.searchParams.get("limit")).toBe("50");
            expect(parsed.searchParams.has("page")).toBe(false);
        });
    });

    describe("3. formatSitemapDate", () => {
        it("formats date to W3C format without milliseconds", () => {
            const formatted = formatSitemapDate("2026-09-04T10:20:30.123Z");
            expect(formatted).toBe("2026-09-04T10:20:30Z");
            expect(formatted).not.toMatch(/\.\d{3}Z$/);
        });
    });

    describe("4. isValidSitemapUrl Gatekeeper", () => {
        it("accepts valid canonical HTTPS public routes on esparex.in", () => {
            expect(isValidSitemapUrl("https://esparex.in")).toBe(true);
            expect(isValidSitemapUrl("https://esparex.in/")).toBe(true);
            expect(isValidSitemapUrl("https://esparex.in/about")).toBe(true);
            expect(isValidSitemapUrl("https://esparex.in/terms")).toBe(true);
            expect(isValidSitemapUrl("https://esparex.in/search")).toBe(false); // Internal search excluded
            expect(isValidSitemapUrl("https://esparex.in/category/mobiles")).toBe(true);
            expect(isValidSitemapUrl("https://esparex.in/ads/iphone-13-ad-12345")).toBe(true);
            expect(isValidSitemapUrl("https://esparex.in/business/repair-hub-biz-99")).toBe(true);
            expect(isValidSitemapUrl("https://esparex.in/services/screen-repair-srv-1")).toBe(true);
            expect(isValidSitemapUrl("https://esparex.in/spare-part-listings/oled-part-2")).toBe(true);
            expect(isValidSitemapUrl("https://esparex.in/brands/apple-brand1")).toBe(true);
            expect(isValidSitemapUrl("https://esparex.in/models/iphone-15-model1")).toBe(true);
            expect(isValidSitemapUrl("https://esparex.in/seller/john-doe-user1")).toBe(true);
        });

        it("rejects non-HTTPS and insecure protocols", () => {
            expect(isValidSitemapUrl("http://esparex.in/")).toBe(false);
            expect(isValidSitemapUrl("http://esparex.in/about")).toBe(false);
            expect(isValidSitemapUrl("ftp://esparex.in/about")).toBe(false);
        });

        it("rejects admin and other subdomains (*.esparex.in)", () => {
            expect(isValidSitemapUrl("https://admin.esparex.in/")).toBe(false);
            expect(isValidSitemapUrl("https://admin.esparex.in/login")).toBe(false);
            expect(isValidSitemapUrl("https://api.esparex.in/v1/listings")).toBe(false);
            expect(isValidSitemapUrl("https://staging.esparex.in/about")).toBe(false);
            expect(isValidSitemapUrl("https://preview.esparex.in/about")).toBe(false);
        });

        it("rejects query parameters, hash fragments, and custom ports", () => {
            expect(isValidSitemapUrl("https://esparex.in/about?ref=share")).toBe(false);
            expect(isValidSitemapUrl("https://esparex.in/about#section")).toBe(false);
            expect(isValidSitemapUrl("https://esparex.in:3000/about")).toBe(false);
        });

        it("rejects private, internal, authentication, and user management routes", () => {
            expect(isValidSitemapUrl("https://esparex.in/admin")).toBe(false);
            expect(isValidSitemapUrl("https://esparex.in/account/profile")).toBe(false);
            expect(isValidSitemapUrl("https://esparex.in/chat")).toBe(false);
            expect(isValidSitemapUrl("https://esparex.in/messages")).toBe(false);
            expect(isValidSitemapUrl("https://esparex.in/login")).toBe(false);
            expect(isValidSitemapUrl("https://esparex.in/register")).toBe(false);
            expect(isValidSitemapUrl("https://esparex.in/post-ad")).toBe(false);
            expect(isValidSitemapUrl("https://esparex.in/post-service")).toBe(false);
            expect(isValidSitemapUrl("https://esparex.in/edit-ad/123")).toBe(false);
            expect(isValidSitemapUrl("https://esparex.in/api/v1/health")).toBe(false);
            expect(isValidSitemapUrl("https://esparex.in/internal/revalidate")).toBe(false);
            expect(isValidSitemapUrl("https://esparex.in/offline")).toBe(false);
            expect(isValidSitemapUrl("https://esparex.in/unauthorized")).toBe(false);
        });

        it("rejects redirect-only and non-canonical category paths", () => {
            expect(isValidSitemapUrl("https://esparex.in/browse-services")).toBe(false);
            expect(isValidSitemapUrl("https://esparex.in/browse-spare-parts")).toBe(false);
            expect(isValidSitemapUrl("https://esparex.in/spare-parts/screen")).toBe(false);
            expect(isValidSitemapUrl("https://esparex.in/business")).toBe(false); // bare 301
            expect(isValidSitemapUrl("https://esparex.in/category/mobile-phones")).toBe(false); // 301 redirect
            expect(isValidSitemapUrl("https://esparex.in/search")).toBe(false); // internal search excluded from sitemap
            expect(isValidSitemapUrl("https://esparex.in/search?q=test")).toBe(false); // filtered search has query params
        });
    });

}
