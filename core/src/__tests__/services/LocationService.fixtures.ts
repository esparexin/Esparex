import mongoose from 'mongoose';

jest.mock("@esparex/core/config/db", () => ({
    getUserConnection: () => ({
        models: {},
        model: () => ({
            find: jest.fn().mockReturnValue({
                select: jest.fn().mockReturnValue({
                    lean: jest.fn().mockResolvedValue([]),
                }),
            }),
        }),
    }),
    getAdminConnection: () => ({
        models: {},
        model: () => ({
            find: jest.fn().mockReturnValue({
                select: jest.fn().mockReturnValue({
                    lean: jest.fn().mockResolvedValue([]),
                }),
            }),
        }),
    }),
}));

jest.mock("@esparex/core/models/Location", () => ({
    __esModule: true,
    default: {
        findOne: jest.fn(),
        create: jest.fn(),
        find: jest.fn(),
        findById: jest.fn(),
        aggregate: jest.fn(),
    },
}));

jest.mock("@esparex/core/models/LocationAnalytics", () => ({
    __esModule: true,
    default: {
        updateOne: jest.fn(),
        find: jest.fn(),
    },
}));

jest.mock("@esparex/core/models/AdminBoundary", () => ({
    __esModule: true,
    default: { find: jest.fn() },
}));

jest.mock("@esparex/core/utils/redisCache", () => ({
    getCache: jest.fn().mockResolvedValue(null),
    setCache: jest.fn().mockResolvedValue(undefined),
    CACHE_KEYS: {
        reverseGeocode: (lat: number, lng: number) => `reverse:${lat}:${lng}`,
    },
    CACHE_TTLS: { REVERSE_GEOCODE: 300 },
}));

jest.mock('../../domains/location/application/NominatimGeocode', () => ({
    resolveSettlementWithNominatim: jest.fn().mockResolvedValue(null),
    reverseGeocodeViaNominatim: jest.fn().mockResolvedValue(null),
}));

import Location from "../../models/Location";
import AdminBoundary from "../../models/AdminBoundary";
import {
    getAreasByCityId,
    getCitiesByStateId,
    getDefaultCenterLocation,
    getStateLocations
} from "../../domains/location/application/LocationHierarchyService";
import { lookupLocationByPincode } from "../../domains/location/application/LocationSearchService";
import { normalizeLocation } from "../../domains/location/application/LocationNormalizer";
import { reverseGeocode } from "../../domains/location/application/ReverseGeocodeService";

const mockLocationModel = Location as any;

const mockAdminBoundary = AdminBoundary as any;

const mockFindOneResult = (value: unknown) => {
    const chain = {
        lean: jest.fn().mockResolvedValue(value),
        sort: jest.fn().mockReturnThis(),
    };
    return {
        select: jest.fn().mockReturnValue(chain),
    };
};

const mockFindChain = (value: unknown[] = []) => ({
    select: jest.fn().mockReturnValue({
        skip: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(value),
    }),
});

const publicCanonicalFilter = {
isActive: true,
verificationStatus: { $in: ["verified", "pending", null] },
};

export {
    mockAdminBoundary,
    mockLocationModel,
    mockFindOneResult,
    reverseGeocode,
    mongoose,
    getDefaultCenterLocation,
    mockFindChain,
    getStateLocations,
    publicCanonicalFilter,
    getCitiesByStateId,
    getAreasByCityId,
    lookupLocationByPincode,
    normalizeLocation
};
