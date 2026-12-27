import { POST } from '@/app/internal/revalidate/route';
import { revalidateTag, revalidatePath } from 'next/cache';
import { LISTING_CACHE_TAG, REVALIDATE_SECRET_HEADER, REVALIDATE_PATH, revalidateResponseSchema } from '@esparex/contracts';
import * as userServer from '@/lib/api/user/server';
import { AUTH_COOKIE_NAME } from '@/lib/authHelpers';
import { afterEach, describe, expect, it, vi } from "vitest";
import {
    buildBrowseBrandOptions,
    parseBrowseTokenList,
    resolveBrowseBrandLabels,
    resolveBrowseBrandSelection,
    resolveBrowseCategorySelection,
    serializeBrowseTokenList,
} from "@/lib/browse/browseFilterNormalization";

import { listingFetchOptions, loadPublicBrowsePage } from "@/lib/browse/loadPublicBrowsePage";
import { API_ROUTES } from "@/lib/api/routes";

vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined }) }));

it('isolates authenticated listing requests and retains anonymous revalidation', () => {
    const get = vi.fn().mockReturnValue({ value: 'opaque;extra=unsafe' });
    expect(listingFetchOptions({ get })).toEqual({
        cache: 'no-store', redirect: 'error',
        headers: { Accept: 'application/json', Cookie: `${AUTH_COOKIE_NAME}=opaque%3Bextra%3Dunsafe` },
    });
    expect(get).toHaveBeenCalledTimes(1);
    expect(listingFetchOptions({ get: () => undefined })).toEqual({
        next: { revalidate: 60, tags: [LISTING_CACHE_TAG] },
    });
});

it('rejects an off-origin session destination before fetching', () => {
    const target = vi.spyOn(userServer, 'buildUserApiUrl').mockReturnValue('https://untrusted.invalid/');
    try {
        expect(() => listingFetchOptions({ get: () => ({ name: AUTH_COOKIE_NAME, value: 'opaque' }) }))
            .toThrow('Invalid listing API origin');
    } finally {
        target.mockRestore();
    }
});

const api = vi.hoisted(() => ({ getCategories: vi.fn(), getAdsPage: vi.fn() }));
vi.mock("@/lib/api/user/categories", () => ({ getCategories: api.getCategories }));
vi.mock("@/lib/api/user/listings", () => ({ getAdsPage: api.getAdsPage }));

const CATEGORY_ID = "507f1f77bcf86cd799439011";
const BRAND_ID = "507f1f77bcf86cd799439012";
const SECOND_BRAND_ID = "507f1f77bcf86cd799439013";

describe("browseFilterNormalization", () => {
    it("normalizes browse token lists", () => {
        expect(parseBrowseTokenList(" apple, samsung ,apple ")).toEqual(["apple", "samsung"]);
        expect(serializeBrowseTokenList([" apple ", "apple", "samsung"])).toBe("apple,samsung");
    });

    it("resolves category tokens to canonical ids when categories are available", () => {
        expect(resolveBrowseCategorySelection("phones", [
            { id: CATEGORY_ID, name: "Phones", slug: "phones" } as NonNullable<Parameters<typeof resolveBrowseCategorySelection>[1]>[0],
        ])).toEqual({
            categoryId: CATEGORY_ID,
            category: undefined,
            label: "Phones",
        });

        expect(resolveBrowseCategorySelection(CATEGORY_ID)).toEqual({
            categoryId: CATEGORY_ID,
            category: undefined,
            label: null,
        });

        expect(resolveBrowseCategorySelection("repair-tools")).toEqual({
            categoryId: undefined,
            category: "repair-tools",
            label: "repair-tools",
        });
    });

    it("builds brand options and resolves mixed brand tokens to canonical ids", () => {
        const options = buildBrowseBrandOptions([
            { brand: "Apple", brandId: BRAND_ID },
            { brand: "Samsung", brandId: SECOND_BRAND_ID },
            { brand: "Apple", brandId: BRAND_ID },
        ]);

        expect(options).toEqual([
            { value: BRAND_ID, label: "Apple" },
            { value: SECOND_BRAND_ID, label: "Samsung" },
        ]);

        expect(
            resolveBrowseBrandSelection(["Apple", SECOND_BRAND_ID], options)
        ).toEqual([BRAND_ID, SECOND_BRAND_ID]);

        expect(
            resolveBrowseBrandLabels([BRAND_ID, "Samsung"], options)
        ).toEqual(["Apple", "Samsung"]);
    });
});

describe("server browse queries", () => {
    it.each([
        { route: "search", category: "phones", expectedType: "ad", parallel: false },
        { route: "search", category: CATEGORY_ID, expectedType: "ad", parallel: true },
        { route: "services", category: CATEGORY_ID, expectedType: "service", parallel: false },
    ] as const)("loads $route with $category", async ({ route, category, expectedType, parallel }) => {
        vi.clearAllMocks();
        const categories = [{ id: CATEGORY_ID, name: "Phones", slug: "phones" }];
        const results = { data: [], pagination: { page: 2 } };
        api.getCategories.mockResolvedValue(categories);
        api.getAdsPage.mockResolvedValue(results);
        const pending = loadPublicBrowsePage({
            type: "ad", category, page: 2, q: "screen", condition: "power_on", brands: BRAND_ID, sort: "price_low_high",
            locationId: "city", radiusKm: 10, minPrice: 0, maxPrice: 900,
        }, route);
        await Promise.resolve(); // Resolve request cookies before checking parallel dispatch.
        expect(api.getAdsPage).toHaveBeenCalledTimes(parallel ? 1 : 0);
        await expect(pending).resolves.toEqual({ initialCategories: categories, initialResults: results });
        expect(api.getCategories).toHaveBeenCalledWith({ fetchOptions: { next: { revalidate: 3600 } } });
        expect(api.getAdsPage).toHaveBeenCalledTimes(1);
        expect(api.getAdsPage).toHaveBeenCalledWith({
            type: expectedType, categoryId: CATEGORY_ID, page: 2, limit: 20, status: "live",
            search: "screen", deviceCondition: "power_on", brandId: BRAND_ID, sortBy: "price-low", locationId: "city",
            radiusKm: 10, minPrice: 0, maxPrice: 900,
        }, { endpoint: API_ROUTES.USER.LISTINGS, fetchOptions: { next: { revalidate: 60, tags: [LISTING_CACHE_TAG] } } });
    });

    it.each([
        { route: "search", category: undefined, expected: { type: "ad" } },
        { route: "search", category: CATEGORY_ID, expected: { type: "ad", categoryId: CATEGORY_ID } },
        { route: "search", category: "phones", expected: { type: "ad", category: "phones" } },
        { route: "services", category: "phones", expected: { type: "service", category: "phones" } },
    ] as const)("keeps $route results and $category filters when the category request fails", async ({ route, category, expected }) => {
        api.getCategories.mockRejectedValueOnce(new Error("Catalog unavailable"));
        const results = { data: [{ id: "listing" }], pagination: { page: 1 } };
        api.getAdsPage.mockResolvedValueOnce(results);
        const page = await loadPublicBrowsePage({ type: "ad", category, q: "screen" }, route);
        expect(page.initialCategories).toBeUndefined();
        expect(page.initialResults).toBe(results);
        expect(api.getAdsPage).toHaveBeenLastCalledWith(
            { ...expected, search: "screen", page: 1, limit: 20, status: "live" }, expect.anything()
        );
    });

    it("omits radius without a location and leaves unresolved slugs out of the ID filter", async () => {
        api.getCategories.mockResolvedValue([]);
        await loadPublicBrowsePage({ type: "all", category: "unknown", radiusKm: 20 }, "search");
        expect(api.getAdsPage).toHaveBeenLastCalledWith(
            { type: "all", page: 1, limit: 20, status: "live" }, expect.anything()
        );
    });
});


vi.mock('next/cache', () => ({ revalidateTag: vi.fn(), revalidatePath: vi.fn() }));

describe('Anonymous browse invalidation', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
        vi.clearAllMocks();
    });

    const request = async (credential: string, tag = LISTING_CACHE_TAG as string) => {
        const response = await POST(new Request(new URL(REVALIDATE_PATH, 'https://web.invalid'), {
            method: 'POST', headers: { [REVALIDATE_SECRET_HEADER]: credential },
            body: JSON.stringify({ tag }),
        }));
        const result = revalidateResponseSchema.parse(await response.json());
        expect(JSON.stringify(result)).not.toContain(credential);
        return { status: response.status, success: result.success };
    };

    it('fails closed without a configured secret or with invalid credentials', async () => {
        vi.stubEnv('INTERNAL_REVALIDATE_SECRET', undefined);
        vi.stubEnv('REVALIDATE_SECRET', undefined);
        expect(await request('forged')).toEqual({ status: 401, success: false });
        vi.stubEnv('INTERNAL_REVALIDATE_SECRET', crypto.randomUUID());
        expect(await request(crypto.randomUUID())).toEqual({ status: 401, success: false });
        expect(revalidateTag).not.toHaveBeenCalled();
        expect(revalidatePath).not.toHaveBeenCalled();
    });

    it('only purges the contracted listing tag and reports failures', async () => {
        const secret = crypto.randomUUID();
        vi.stubEnv('INTERNAL_REVALIDATE_SECRET', secret);
        expect(await request(secret, 'unrelated')).toEqual({ status: 400, success: false });
        expect(revalidateTag).not.toHaveBeenCalled();
        vi.mocked(revalidateTag).mockImplementationOnce(() => { throw new Error('Unavailable'); });
        expect(await request(secret)).toEqual({ status: 500, success: false });
        expect(await request(secret)).toEqual({ status: 200, success: true });
        expect(revalidateTag).toHaveBeenCalledWith(LISTING_CACHE_TAG, { expire: 0 });
        expect(revalidatePath).toHaveBeenCalledWith('/');
    });
});
