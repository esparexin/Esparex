import express from "express";
import inject from "light-my-request";
import { AdAggregationService, getBlockedSellerIds, readThroughListingCache } from '@esparex/core';
import { getHomeFeedAds, getTrendingAds } from '@esparex/core/domains/discovery';
import { getHomeFeed, getTrending, getListings } from '../../controllers/listing/getListings.controller';
import { listingCacheControl } from '../../middleware/publicCacheControl';

jest.mock('@esparex/core/domains/discovery', () => ({
    ...jest.requireActual('@esparex/core/domains/discovery'),
    getHomeFeedAds: jest.fn(), getTrendingAds: jest.fn(),
}));

jest.mock('@esparex/core', () => ({
    ...jest.requireActual('@esparex/core'),
    getBlockedSellerIds: jest.fn(),
    AdAggregationService: { getAds: jest.fn() },
}));

jest.mock("@esparex/core/utils/redisCache", () => ({
    ...jest.requireActual('@esparex/core/utils/redisCache'),
    readThroughListingCache: jest.fn((_key, _ttl, build) => build()),
}));

import listingRoutes from "../../routes/listingRoutes";

jest.setTimeout(15000);

const buildApp = () => {
    const app = express();
    app.use(express.json());
    app.use("/api/v1/listings", listingRoutes);
    return app;
};



describe("listing routes precedence", () => {
    const app = buildApp();

    it("keeps /mine protected instead of resolving it as a public listing slug", async () => {
        const response = await inject(app, {
            method: "GET",
            url: "/api/v1/listings/mine",
        });

        expect(response.statusCode).toBe(401);
        expect(response.json()).toEqual(
            expect.objectContaining({
                success: false,
            })
        );
    });

    it("keeps /mine/stats protected instead of resolving it as a public listing slug", async () => {
        const response = await inject(app, {
            method: "GET",
            url: "/api/v1/listings/mine/stats",
        });

        expect(response.statusCode).toBe(401);
        expect(response.json()).toEqual(
            expect.objectContaining({
                success: false,
            })
        );
    });

    it("mounts the canonical phone reveal route", () => {
        const stack = listingRoutes.stack;
        expect(stack.some((layer) => layer.route?.path === "/:id/phone")).toBe(true);
    });
});

describe('Listing viewer boundaries', () => {
    const app = express();
    const a = '654321654321654321654321';
    const b = '123456123456123456123456';
    app.use((req, _res, next) => {
        const id = req.headers.authorization;
        if (id === a || id === b) Object.assign(req, { user: { _id: id, role: 'user' } });
        next();
    });
    app.get('/home', listingCacheControl, getHomeFeed);
    app.get('/trending', listingCacheControl, getTrending);
    app.get('/', listingCacheControl, getListings);
    const request = (url: string, authorization?: string) =>
        inject(app, { url, headers: authorization ? { authorization } : {} }).then(response => {
            if (response.statusCode !== 200) throw new Error(response.body);
            return response;
        });

    it.each(['/home', '/trending'])('filters %s without mutating another viewer’s feed', async url => {
        const ads = [{ id: a, title: 'Phone', sellerId: a }, { id: b, title: 'Tablet', sellerId: { id: b } }];
        for (const load of [getHomeFeedAds, getTrendingAds]) {
            (load as jest.Mock).mockResolvedValue({ ads });
        }
        (getBlockedSellerIds as jest.Mock).mockImplementation(async id => [id]);
        const [left, right, guest] = await Promise.all([request(url, a), request(url, b), request(url)]);
        expect(left.json().data.ads.map((ad: { id: string }) => ad.id)).toEqual([b]);
        expect(right.json().data.ads.map((ad: { id: string }) => ad.id)).toEqual([a]);
        expect(guest.json().data.ads).toHaveLength(2);
        expect(left.headers.etag).not.toBe(right.headers.etag);
        expect(right.headers['cache-control']).toContain('private, no-store');
    });

    it('bypasses shared search for viewers, expired credentials and zero coordinates', async () => {
        (AdAggregationService.getAds as jest.Mock).mockImplementation(async (_filters, _page, options) => ({
            data: [{ id: options.viewerId ?? 'public', title: 'Phone' }], pagination: { page: 1, limit: 20 },
        }));
        for (const viewer of [a, b, 'expired']) {
            const response = await request('/', viewer);
            expect(response.json().data[0].id).toBe(viewer === 'expired' ? 'public' : viewer);
        }
        expect((await request('/?lat=0&lng=0')).statusCode).toBe(200);
        expect(readThroughListingCache).not.toHaveBeenCalled();
        expect((await request('/')).statusCode).toBe(200);
        expect(readThroughListingCache).toHaveBeenCalledTimes(1);
    });
});
