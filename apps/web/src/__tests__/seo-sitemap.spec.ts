import { describe, expect, it, vi, afterEach } from "vitest";
import sitemap, { BASE_URL } from "@/app/sitemap";
import { registerSitemapHelpers } from './sitemapHelpersCases';
import { installSitemapMocks } from './sitemapMocks';
import { registerRobotsAndPrivacy } from './robotsAndPrivacyCases';

describe("SEO & Sitemap Hardening Regression Suite", () => {
    registerSitemapHelpers();
    describe("5. Sitemap Generation & Policy Validation", () => {
        const originalFetch = global.fetch;

        installSitemapMocks();
        afterEach(() => {
            global.fetch = originalFetch;
        });

        it("contains all static canonical routes with https://esparex.in base", async () => {
            const entries = await sitemap();
            const urls = entries.map((e) => e.url);

            const expectedStatic = [
                "https://esparex.in",
                "https://esparex.in/about",
                "https://esparex.in/contact",
                "https://esparex.in/faq",
                "https://esparex.in/how-it-works",
                "https://esparex.in/privacy",
                "https://esparex.in/safety-tips",
                "https://esparex.in/services",
                "https://esparex.in/site-map",
                "https://esparex.in/terms",
            ];

            for (const expected of expectedStatic) {
                expect(urls).toContain(expected);
            }
        });

        it("omits lastModified, changeFrequency, and priority metadata from all entries (loc-only)", async () => {
            const entries = await sitemap();
            expect(entries.length).toBeGreaterThan(0);

            for (const entry of entries) {
                expect(entry.url).toBeDefined();
                expect(typeof entry.url).toBe("string");
                expect(entry.lastModified).toBeUndefined();
                expect(entry.changeFrequency).toBeUndefined();
                expect(entry.priority).toBeUndefined();
            }
        });

        it("strictly enforces canonical host https://esparex.in and BASE_URL constant", async () => {
            expect(BASE_URL).toBe("https://esparex.in");

            const entries = await sitemap();
            for (const entry of entries) {
                const parsed = new URL(entry.url);
                expect(parsed.origin).toBe("https://esparex.in");
                expect(parsed.hostname).toBe("esparex.in");
                expect(parsed.protocol).toBe("https:");
                expect(parsed.port).toBe("");
            }
        });

        it("excludes redirect-only routes and parameter query search pages", async () => {
            const entries = await sitemap();
            const urls = entries.map((e) => e.url);

            expect(urls.some((u) => u.includes("/browse-services"))).toBe(false);
            expect(urls.some((u) => u.includes("/browse-spare-parts"))).toBe(false);
            expect(urls.some((u) => u.includes("/spare-parts/"))).toBe(false);
            expect(urls.some((u) => u.includes("/search?"))).toBe(false);

            // /search route should not be in sitemap per Google guidelines
            expect(urls).not.toContain("https://esparex.in/search");

            // Brand, model, and seller profile pages are excluded from sitemap to prevent thin/empty content and curator exposure
            expect(urls.some((u) => u.includes("/brands/"))).toBe(false);
            expect(urls.some((u) => u.includes("/models/"))).toBe(false);
            expect(urls.some((u) => u.includes("/seller/"))).toBe(false);
        });

        it("excludes private, account, and internal routes", async () => {
            const entries = await sitemap();
            const urls = entries.map((e) => e.url);

            expect(urls.some((u) => u.includes("/account"))).toBe(false);
            expect(urls.some((u) => u.includes("/chat"))).toBe(false);
            expect(urls.some((u) => u.includes("/post-"))).toBe(false);
            expect(urls.some((u) => u.includes("/edit-"))).toBe(false);
            expect(urls.some((u) => u.includes("/internal/"))).toBe(false);
            expect(urls.some((u) => u.includes("/api/"))).toBe(false);
        });

        it("never includes admin, staging, preview, or localhost hosts", async () => {
            const entries = await sitemap();
            const urls = entries.map((e) => e.url);

            for (const url of urls) {
                expect(url).not.toContain("localhost");
                expect(url).not.toContain("admin.esparex.in");
                expect(url).not.toContain("preview");
                expect(url).not.toContain("staging");
                const parsedUrl = new URL(url);
                expect(parsedUrl.protocol).toBe("https:");
                expect(parsedUrl.hostname).toBe("esparex.in");
            }
        });

        it("uses listing titles for public routes when the feed omits slugs", async () => {
            global.fetch = vi.fn().mockImplementation(async (url: string) => ({
                ok: true,
                json: async () => ({ data: { items: url.includes("listingType=")
                    ? [{ id: "abc123", title: "Phone Battery", status: "live" }] : [] } }),
            }));
            const urls = (await sitemap()).map(entry => new URL(entry.url).pathname);
            for (const path of ["ads", "services", "spare-part-listings"]) {
                expect(urls).toContain(`/${path}/phone-battery-abc123`);
            }
        });

        it("includes spare-part listings with canonical slug-id format (BUG-2, BUG-6, BUG-8)", async () => {
            const entries = await sitemap();
            const urls = entries.map((e) => e.url);

            const sparePartUrls = urls.filter((u) => u.includes("/spare-part-listings/"));
            expect(sparePartUrls.length).toBeGreaterThan(0);
            expect(sparePartUrls).toContain("https://esparex.in/spare-part-listings/oled-display-part-1");
            expect(sparePartUrls).toContain("https://esparex.in/spare-part-listings/battery-5000mah-part-2");
        });

        it("uses canonical category slugs and avoids redirect aliases", async () => {
            const entries = await sitemap();
            const urls = entries.map((e) => e.url);

            // Must use canonical 'mobiles', NOT 'mobile-phones' which issues 301
            expect(urls).toContain("https://esparex.in/category/mobiles");
            expect(urls).not.toContain("https://esparex.in/category/mobile-phones");
            expect(urls).toContain("https://esparex.in/category/tablets");
            expect(urls).toContain("https://esparex.in/category/laptops");
            expect(urls).toContain("https://esparex.in/category/spare-parts");
        });

        it("contains zero duplicate URLs", async () => {
            const entries = await sitemap();
            const urls = entries.map((e) => e.url);
            const uniqueUrls = new Set(urls);
            expect(urls.length).toBe(uniqueUrls.size);
        });

        it("excludes draft, deleted, inactive, and non-indexable records from sitemap", async () => {
            global.fetch = vi.fn().mockImplementation(async (url: string) => {
                if (url.includes("listingType=ad")) {
                    return {
                        ok: true,
                        json: async () => ({
                            data: [
                                { id: "ad-live", seoSlug: "valid-live-ad", status: "live" },
                                { id: "ad-draft", seoSlug: "draft-ad", status: "draft" },
                                { id: "ad-deleted", seoSlug: "deleted-ad", status: "live", isDeleted: true },
                                { id: "ad-inactive", seoSlug: "inactive-ad", status: "live", isActive: false },
                                { id: "ad-noindex", seoSlug: "noindex-ad", status: "live", noindex: true },
                            ],
                        }),
                    };
                }
                return { ok: true, json: async () => ({ data: [] }) };
            });

            const entries = await sitemap();
            const urls = entries.map((e) => e.url);

            expect(urls).toContain("https://esparex.in/ads/valid-live-ad-ad-live");
            expect(urls.some((u) => u.includes("draft-ad"))).toBe(false);
            expect(urls.some((u) => u.includes("deleted-ad"))).toBe(false);
            expect(urls.some((u) => u.includes("inactive-ad"))).toBe(false);
            expect(urls.some((u) => u.includes("noindex-ad"))).toBe(false);
        });

        it("rejects malformed IDs and corrupt characters", async () => {
            global.fetch = vi.fn().mockImplementation(async (url: string) => {
                if (url.includes("listingType=ad")) {
                    return {
                        ok: true,
                        json: async () => ({
                            data: [
                                { id: "valid-123", seoSlug: "valid-slug", status: "live" },
                                { id: "../traversal", seoSlug: "traversal-slug", status: "live" },
                                { id: "bad?param=1", seoSlug: "query-slug", status: "live" },
                            ],
                        }),
                    };
                }
                return { ok: true, json: async () => ({ data: [] }) };
            });

            const entries = await sitemap();
            const urls = entries.map((e) => e.url);

            expect(urls).toContain("https://esparex.in/ads/valid-slug-valid-123");
            expect(urls.some((u) => u.includes("traversal"))).toBe(false);
            expect(urls.some((u) => u.includes("query-slug"))).toBe(false);
        });

        it("handles backend API failures safely without crashing and preserves valid static routes", async () => {
            global.fetch = vi.fn().mockImplementation(async () => {
                throw new Error("Connection refused by upstream backend");
            });

            const entries = await sitemap();
            expect(entries.length).toBeGreaterThan(0);

            const urls = entries.map((e) => e.url);
            expect(urls).toContain("https://esparex.in");
            expect(urls).toContain("https://esparex.in/about");
            expect(urls).toContain("https://esparex.in/privacy");
            expect(urls).toContain("https://esparex.in/category/mobiles");
        });
    });

    registerRobotsAndPrivacy();
});
