import { describe, expect, it, vi } from "vitest";
import { toApiResult, unwrapApiPayload, toPaginatedApiResult } from "@/lib/api/result";
import { getBrands, getModels, getScreenSizes, getServiceTypes, getSpareParts } from "@/lib/api/user/masterData";
import { normalizeListing } from "@/lib/api/user/listings/normalizer";

const get = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/client", () => ({ apiClient: { get } }));

describe("response integrity", () => {
    it.each([undefined, null, false, 0, ""])("preserves nullable and falsy values %j", value => {
        expect(unwrapApiPayload(value)).toBe(value ?? null);
        expect(unwrapApiPayload({ data: { success: true, data: value ?? null } })).toBe(value ?? null);
    });

    it("rejects failures before exposing data, including transport wrappers", async () => {
        const failure = { success: false, data: { id: "invalid" }, error: "Rejected" };
        for (const body of [failure, { data: failure }, { success: true }, { success: "false", data: [] }]) {
            const result = await toApiResult(Promise.resolve(body));
            expect(result.data).toBeNull();
            expect(result.error).toBeTruthy();
        }
    });

    it("rejects invalid pages and malformed collections", async () => {
        for (const data of [{ items: false }, { items: [], pagination: { page: -1, limit: 10 } }]) {
            expect((await toPaginatedApiResult(Promise.resolve({ data }))).error).toBeTruthy();
        }
    });

    it.each([getBrands, getModels, getScreenSizes, getServiceTypes, getSpareParts])("rejects malformed %s", async read => {
        for (const data of [{ items: {} }, [{ id: "x" }], [{ name: "Apple" }], [{ id: "x", name: 1 }]]) {
            get.mockResolvedValueOnce({ data: { success: true, data } });
            await expect(read("category")).rejects.toThrow();
        }
    });

    it("validates Mongo _id references and empty results", async () => {
        get.mockResolvedValueOnce({ data: { success: true, data: { items: [{ _id: "b", name: "Apple" }], total: 1 } } });
        expect(await getBrands("category")).toMatchObject([{ id: "b", name: "Apple" }]);
        get.mockResolvedValueOnce({ data: [] });
        expect(await getModels("b")).toEqual([]);
    });

    it("validates populated references and omits null slugs and preserves nullable cursors", async () => {
        get.mockResolvedValueOnce({ data: { success: true, data: [{ id: "b", name: "Apple", slug: null,
            categoryIds: [{ _id: "c" }], isActive: false }] } });
        const brands = await getBrands("c");
        expect(brands[0]).toMatchObject({ id: "b", isActive: false, categoryIds: ["c"] });
        expect(brands[0]).not.toHaveProperty("slug");
        const page = await toPaginatedApiResult(Promise.resolve({ success: true, data: [],
            meta: { pagination: { page: 1, limit: 10, total: 0, cursor: null, hasMore: false } } }));
        expect(page.data?.pagination).toMatchObject({ cursor: null, total: 0, hasMore: false });
    });

    it("does not construct a listing on invalid input", () => {
        for (const data of [null, {}, { id: "x", title: "Phone", sparePartsSnapshot: [{ id: "p" }] }, { id: "x", title: "Phone", price: "bad" },
            { id: "x", title: "Phone", price: 0, images: [1] }]) {
            expect(() => normalizeListing(data)).toThrow();
        }
    });
});
