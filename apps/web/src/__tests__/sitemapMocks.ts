import { vi, beforeEach } from "vitest";

export function installSitemapMocks() {
    beforeEach(() => {
        // Mock fetch to simulate API returning live listings
        global.fetch = vi.fn().mockImplementation(async (url: string) => {
            if (url.includes("listingType=ad")) {
                return {
                    ok: true,
                    json: async () => ({
                        data: [
                            { id: "ad-1", seoSlug: "iphone-13", status: "live", updatedAt: "2026-09-01T00:00:00.000Z" },
                            { id: "ad-2", seoSlug: "samsung-s21", status: "live", updatedAt: "2026-09-02T00:00:00.000Z" },
                        ],
                    }),
                };
            }
            if (url.includes("listingType=service")) {
                return {
                    ok: true,
                    json: async () => ({
                        data: [
                            { id: "srv-1", slug: "screen-repair", status: "live", updatedAt: "2026-09-01T00:00:00.000Z" },
                        ],
                    }),
                };
            }
            if (url.includes("listingType=spare_part")) {
                return {
                    ok: true,
                    json: async () => ({
                        data: [
                            { id: "part-1", slug: "oled-display", status: "live", updatedAt: "2026-09-01T00:00:00.000Z" },
                            { id: "part-2", slug: "battery-5000mah", status: "live", updatedAt: "2026-09-02T00:00:00.000Z" },
                        ],
                    }),
                };
            }
            if (url.includes("businesses")) {
                return {
                    ok: true,
                    json: async () => ({
                        data: [
                            { id: "biz-1", slug: "apex-repairs", status: "active", updatedAt: "2026-09-01T00:00:00.000Z" },
                        ],
                    }),
                };
            }
            if (url.includes("catalog/brands")) {
                return {
                    ok: true,
                    json: async () => ({
                        data: [
                            { id: "brand-1", slug: "apple", name: "Apple" },
                        ],
                    }),
                };
            }
            if (url.includes("catalog/models")) {
                return {
                    ok: true,
                    json: async () => ({
                        data: [
                            { id: "model-1", slug: "iphone-15", name: "iPhone 15" },
                        ],
                    }),
                };
            }
            if (url.includes("users/sellers")) {
                return {
                    ok: true,
                    json: async () => ({
                        data: {
                            items: [
                                { id: "user-1", slug: "john-doe", status: "active" },
                            ],
                            total: 1,
                        },
                    }),
                };
            }
            return { ok: false, status: 404 };
        });
    });

}
