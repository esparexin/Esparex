const mockDetail = jest.fn();
const mockSuccess = jest.fn();
const mockError = jest.fn();
const mockGetAds = jest.fn();

jest.mock('@esparex/core', () => ({
    ...jest.requireActual('@esparex/core'),
    AdDetailService: { getListingDetailById: (...args: unknown[]) => mockDetail(...args) },
    AdAggregationService: {
        getAds: (...args: unknown[]) => mockGetAds(...args),
    },
}));

jest.mock("../../utils/respond", () => ({
    sendSuccessResponse: (...args: unknown[]) => mockSuccess(...args),
    respond: jest.fn((data: unknown) => data),
}));

import type { Request, Response } from "express";
import { LISTING_STATUS } from "@esparex/contracts";
import { getListingDetail, getListings } from "../../controllers/listing/getListings.controller";

describe("getListings.controller spare-part discovery", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("returns a standardized pagination envelope for public spare-part browse via unified getListings", async () => {
        mockGetAds.mockResolvedValueOnce({
            data: [{ id: "part-1", title: "iPhone screen" }],
            pagination: { page: 2, limit: 20, total: 45, hasMore: true, totalPages: 3 },
        });

        const req = {
            query: {
                page: "2",
                limit: "20",
                listingType: "spare_part"
            },
        } as Request;

        const res = {
            json: jest.fn(),
        } as Response;

        const next = jest.fn();

        await getListings(req, res, next);

        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                success: true,
                data: [{ id: "part-1", title: "iPhone screen" }],
                pagination: expect.objectContaining({
                    page: 2,
                    limit: 20,
                    total: 45,
                    hasMore: true,
                    totalPages: 3,
                }),
            })
        );
        
        expect(mockGetAds).toHaveBeenCalledWith(
            expect.objectContaining({
                listingType: "spare_part"
            }),
            expect.any(Object),
            expect.any(Object)
        );
    });
});

jest.mock("../../utils/errorResponse", () => ({
    sendErrorResponse: (...args: unknown[]) => mockError(...args),
}));

describe("listing detail visibility", () => {
    const id = "64b000000000000000000001";
    const owner = { _id: "owner", role: "user" };
    const buyer = { _id: "buyer", role: "user" };
    it.each([
        [LISTING_STATUS.PENDING, undefined, false],
        [LISTING_STATUS.PENDING, buyer, false],
        [LISTING_STATUS.PENDING, owner, true],
        [LISTING_STATUS.PENDING, { _id: "admin", role: "admin" }, true],
        [LISTING_STATUS.SOLD, buyer, true],
        [LISTING_STATUS.EXPIRED, undefined, true],
        [LISTING_STATUS.LIVE, undefined, true],
    ] as const)("checks %s for %j", async (status, user, visible) => {
        jest.clearAllMocks();
        const ad = { status, sellerId: { _id: owner._id } };
        mockDetail.mockResolvedValueOnce(ad);
        const req = { params: { id }, user } as Request;
        const res = {} as Response;
        const next = jest.fn();
        await getListingDetail(req, res, next);
        expect(next).not.toHaveBeenCalled();
        if (visible) expect(mockSuccess).toHaveBeenCalledWith(res, ad);
        else expect(mockError).toHaveBeenCalledWith(req, res, 404, "Listing not found");
        expect(visible ? mockError : mockSuccess).not.toHaveBeenCalled();
    });
});
