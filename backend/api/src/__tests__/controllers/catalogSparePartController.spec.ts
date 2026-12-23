import { getBrands } from "../../controllers/admin/catalog/adminBrandController";
import { getServiceTypes } from "../../controllers/admin/catalog/catalogReferenceController";
import { getScreenSizes } from "../../controllers/admin/catalog/screenSizeController";
import { getModels } from "../../controllers/admin/catalog/adminModelController";
import { BrandModel, ServiceTypeModel, ScreenSizeModel, CatalogModel, SparePartModel, getCache, setCache } from "@esparex/core";
import { getSpareParts } from "../../controllers/admin/catalog/catalogSparePartController";
import { Request, Response } from "express";
import mongoose from "mongoose";

jest.mock("@esparex/core/utils/redisCache", () => ({
    getCache: jest.fn(),
    setCache: jest.fn(),
    CACHE_TTLS: { CATEGORIES: 300 }
}));

jest.mock("@esparex/core/domains/catalog/application/services/CatalogReferenceService", () => ({
    ...jest.requireActual("@esparex/core/domains/catalog/application/services/CatalogReferenceService"),
    findCategoryBySlug: jest.fn().mockResolvedValue(null),
    getActiveBrandsForScreenSizes: jest.fn().mockResolvedValue([]),
}));

jest.mock("@esparex/core/domains/catalog/application/services/CatalogBrandModelService", () => ({
    ...jest.requireActual("@esparex/core/domains/catalog/application/services/CatalogBrandModelService"),
    getActiveBrandIds: jest.fn().mockResolvedValue(["active-brand"]),
}));

jest.mock("@esparex/core/domains/catalog/application/services/CatalogSparePartService", () => ({
    ...jest.requireActual("@esparex/core/domains/catalog/application/services/CatalogSparePartService"),
    getActiveBrandIdsForCategories: jest.fn().mockResolvedValue(["brand-1"]),
    getActiveModelIdsForCategories: jest.fn().mockResolvedValue(["model-1"]),
}));

jest.mock("../../controllers/admin/catalog/shared", () => ({
    ...jest.requireActual("../../controllers/admin/catalog/shared"),
    validateActiveCategories: jest.fn().mockResolvedValue({ ok: true }),
    getActiveCategoryIds: jest.fn().mockResolvedValue([]),
}));

const mockExec = jest.fn();
const mockQuery = {
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    populate: jest.fn().mockReturnThis(),
    lean: jest.fn().mockReturnThis(),
    exec: mockExec,
    then: jest.fn().mockImplementation(function (onFulfilled) {
        return mockExec().then(onFulfilled);
    })
};

describe("Catalog list filtering and caching", () => {
    const mockJson = jest.fn();
    const mockRes = {
        json: mockJson,
        setHeader: jest.fn(),
        status: jest.fn().mockReturnThis(),
        end: jest.fn(),
    } as Response;

    beforeEach(() => {
        jest.clearAllMocks();
        mockExec.mockReset();
        SparePartModel.find = jest.fn().mockReturnValue(mockQuery);
        SparePartModel.countDocuments = jest.fn().mockResolvedValue(10);
    });

    const createMockRequest = (categoryId?: string) => ({
        originalUrl: "/api/v1/catalog/spare-parts",
        path: "/api/v1/catalog/spare-parts",
        method: "GET",
        headers: {},
        ip: "127.0.0.1",
        query: categoryId ? { categoryId } : {}
    } as Request);

    describe("With Redis Caching Disabled", () => {
        beforeEach(() => {
            (getCache as jest.Mock).mockResolvedValue(null);
            (setCache as jest.Mock).mockResolvedValue(true);
        });

        it.each([
            ["69c24a14a58d20c75c6b09d8", "Mobile Battery"],
            ["69c24a14a58d20c75c6b09d9", "TV Panel"],
        ])("queries MongoDB for the exact category %s", async (categoryId, name) => {
            const req = createMockRequest(categoryId);
            mockExec.mockResolvedValueOnce([{ _id: "part-1", name }]);
            await getSpareParts(req, { ...mockRes, req });
            expect(SparePartModel.find).toHaveBeenCalledWith(
                expect.objectContaining({ categoryIds: new mongoose.Types.ObjectId(categoryId) })
            );
            expect(mockJson.mock.lastCall?.[0].data.items).toEqual([{ id: "part-1", name }]);
        });
    });

    describe("With Redis Caching Enabled (Cache Key Partitioning Verification)", () => {
        beforeEach(() => {
            const localCacheStore = new Map<string, unknown>();
            (getCache as jest.Mock).mockImplementation(async (key: string) => localCacheStore.get(key) ?? null);
            (setCache as jest.Mock).mockImplementation(async (key: string, value: unknown) => {
                localCacheStore.set(key, value);
                return true;
            });
        });

        it.each([
            ["brands", getBrands, BrandModel],
            ["models", getModels, CatalogModel],
            ["spare-parts", getSpareParts, SparePartModel],
            ["screen-sizes", getScreenSizes, ScreenSizeModel],
            ["service-types", getServiceTypes, ServiceTypeModel],
        ] as const)("isolates cold and warm %s reads across category switches and pages", async (path, handler, model) => {
            const find = jest.fn().mockReturnValue(mockQuery);
            model.find = find;
            model.countDocuments = jest.fn().mockResolvedValue(2);
            const [tv, laptop, mobile] = Array.from({ length: 3 }, () => new mongoose.Types.ObjectId().toString());
            const read = async (categoryId: string, page = "1") => {
                const req = createMockRequest(categoryId);
                Object.assign(req, { path: "/" + path, originalUrl: "/api/v1/catalog/" + path });
                req.query.page = page;
                const res = { ...mockRes, req };
                await handler(req, res);
                return mockJson.mock.lastCall?.[0].data.items;
            };
            const row = (categoryId: string) => ({
                id: categoryId, categoryId, ...(path === "screen-sizes" ? { size: "55" } : { name: "Display" }),
            });
            for (const categoryId of [tv, laptop, mobile]) {
                mockExec.mockResolvedValueOnce([row(categoryId)]);
                expect(await read(categoryId)).toEqual([row(categoryId)]);
                expect(find).toHaveBeenLastCalledWith(expect.objectContaining({
                    [path === "screen-sizes" ? "categoryId" : "categoryIds"]: new mongoose.Types.ObjectId(categoryId),
                }));
            }
            mockExec.mockResolvedValueOnce([{ ...row(tv), page: 2 }]);
            expect(await read(tv, "2")).toEqual([{ ...row(tv), page: 2 }]);
            for (const categoryId of [tv, mobile, laptop]) {
                expect(await read(categoryId)).toEqual([row(categoryId)]);
            }
            expect(find).toHaveBeenCalledTimes(4);
        });

        it("never broadens an unknown service category into the unfiltered list", async () => {
            const req = createMockRequest("missing-category");
            await getServiceTypes(req, { ...mockRes, req });
            expect(mockJson.mock.lastCall?.[0].data.items).toEqual([]);
            expect(getCache).not.toHaveBeenCalled();
        });

        it("partitions admin visibility after status is consumed by the controller", async () => {
            const read = async (status: string) => {
                const req = createMockRequest();
                Object.assign(req, { path: "/brands", originalUrl: "/api/v1/admin/catalog/brands", admin: {} });
                req.query.status = status;
                await getBrands(req, { ...mockRes, req });
                return mockJson.mock.lastCall?.[0].data.items;
            };
            BrandModel.find = jest.fn().mockReturnValue(mockQuery);
            BrandModel.countDocuments = jest.fn().mockResolvedValue(1);
            mockExec.mockResolvedValueOnce([{ id: "brand", name: "Apple", isActive: true }]).mockResolvedValueOnce([{ id: "brand", name: "Apple", isActive: false }]);
            expect(await read("active")).toEqual([{ id: "brand", name: "Apple", isActive: true }]);
            expect(await read("inactive")).toEqual([{ id: "brand", name: "Apple", isActive: false }]);
            expect(await read("active")).toEqual([{ id: "brand", name: "Apple", isActive: true }]);
            expect(BrandModel.find).toHaveBeenCalledTimes(2);
        });

        it.each(["cold", "warm"])("rejects malformed %s rows before caching or returning success", async source => {
            const invalid = { items: [{ id: "part" }], total: 1 };
            if (source === "warm") (getCache as jest.Mock).mockResolvedValueOnce(invalid);
            else mockExec.mockResolvedValueOnce(invalid.items);
            const req = createMockRequest(new mongoose.Types.ObjectId().toString());
            await getSpareParts(req, { ...mockRes, req });
            expect(mockJson.mock.lastCall?.[0]).toMatchObject({ success: false });
            expect(setCache).not.toHaveBeenCalled();
        });

        it("does not reuse a validator across distinct warm results", async () => {
            const read = async (categoryId: string) => {
                const req = createMockRequest(categoryId);
                const res = { ...mockRes, req, setHeader: jest.fn() };
                await getSpareParts(req, res);
                return res.setHeader.mock.calls.find(([key]) => key === "ETag")?.[1];
            };
            const first = new mongoose.Types.ObjectId().toString();
            const second = new mongoose.Types.ObjectId().toString();
            mockExec.mockResolvedValueOnce([{ id: "part", name: "Battery" }]).mockResolvedValueOnce([{ id: "part", name: "Panel" }]);
            await read(first);
            await read(second);
            const tag = await read(first);
            expect(tag).toBeDefined();
            expect(await read(second)).not.toBe(tag);
            expect(SparePartModel.find).toHaveBeenCalledTimes(2);
            expect(mockJson.mock.lastCall?.[0].data.items).toEqual([{ id: "part", name: "Panel" }]);
        });
    });
});
