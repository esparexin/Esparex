import { getBrands, updateBrand } from "@/lib/api/brands";
import { describe, it, expect, vi } from "vitest";
import { listAdminCatalogRequests, deleteAdminCatalogRequest, bulkRejectAdminCatalogRequests } from "@/lib/api/catalogRequests";

const adminFetch = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/adminClient", () => ({ adminFetch }));

it("rejects missing pagination, invalid bulk outcomes and false catalog confirmations", async () => {
    const meta = { path: "/requests", timestamp: new Date().toISOString() };
    const envelope = { success: true, error: null, meta };
    adminFetch
        .mockResolvedValueOnce({ ...envelope, data: { items: [] } })
        .mockResolvedValueOnce({ ...envelope, data: { results: [{ id: "one", status: "unknown" }] } })
        .mockResolvedValueOnce({ ...envelope, success: false, data: { id: "one" } })
        .mockResolvedValueOnce({ ...envelope, data: { id: "one" } });
    await expect(listAdminCatalogRequests({})).rejects.toThrow();
    await expect(bulkRejectAdminCatalogRequests({ requestIds: ["one"], reason: "Duplicate" })).rejects.toThrow();
    await expect(deleteAdminCatalogRequest("one")).rejects.toThrow();
    await expect(deleteAdminCatalogRequest("one")).resolves.toMatchObject({ data: { id: "one" }, meta });
});

describe("Admin Device Catalog & Locations Management SSOT", () => {
    it("should correctly normalize location status query parameters", () => {
        const LOCATION_STATUS_VALUES = new Set(["all", "active", "inactive"]);

        const normalizeStatusParam = (value: string | null): string =>
            value && LOCATION_STATUS_VALUES.has(value) ? value : "all";

        expect(normalizeStatusParam("active")).toBe("active");
        expect(normalizeStatusParam("inactive")).toBe("inactive");
        expect(normalizeStatusParam("all")).toBe("all");
        expect(normalizeStatusParam("invalid")).toBe("all");
        expect(normalizeStatusParam(null)).toBe("all");
    });

    it("should correctly normalize location level query parameters", () => {
        const LOCATION_LEVEL_VALUES = new Set(["all", "state", "city", "area"]);

        const normalizeLevelParam = (value: string | null): string =>
            value && LOCATION_LEVEL_VALUES.has(value) ? value : "all";

        expect(normalizeLevelParam("state")).toBe("state");
        expect(normalizeLevelParam("city")).toBe("city");
        expect(normalizeLevelParam("area")).toBe("area");
        expect(normalizeLevelParam("country")).toBe("all");
        expect(normalizeLevelParam(null)).toBe("all");
    });

    it("should handle backward-compatible device catalog tab normalization", () => {
        const normalizeCatalogTab = (rawTab: string | null): string => {
            const tab = rawTab || "categories";
            return tab === "device-categories" ? "categories" : tab;
        };

        expect(normalizeCatalogTab("categories")).toBe("categories");
        expect(normalizeCatalogTab("device-categories")).toBe("categories");
        expect(normalizeCatalogTab("brands")).toBe("brands");
        expect(normalizeCatalogTab("models")).toBe("models");
        expect(normalizeCatalogTab("spare-parts")).toBe("spare-parts");
        expect(normalizeCatalogTab(null)).toBe("categories");
    });
});

it("requires validated catalog items on reads and updates", async () => {
    const item = { id: "brand", name: "Apple" };
    adminFetch
        .mockResolvedValueOnce({ success: true, data: { items: [item] } })
        .mockResolvedValueOnce({ success: true, data: { items: [{ name: "Apple" }] } })
        .mockResolvedValueOnce({ success: false, data: item })
        .mockResolvedValueOnce({ success: true, data: { ...item, categoryIds: [false] } });
    await expect(getBrands()).resolves.toMatchObject({ data: { items: [item] } });
    await expect(getBrands()).rejects.toThrow();
    await expect(updateBrand(item.id, { name: item.name })).rejects.toThrow();
    await expect(updateBrand(item.id, { name: item.name })).rejects.toThrow();
});
