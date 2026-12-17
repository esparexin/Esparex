/**
 * Unit tests for editListing.controller.ts
 *
 * Coverage goals:
 *  1. Missing :id param → returns early (getSingleParam returns null)
 *  2. Listing not owned / not found → returns early (getAndVerifyOwnedListing returns null)
 *  3. Immutable field in body → 400 LOCKED_FIELDS
 *  4. location/locationId blocked when listing is LIVE
 *  5. location/locationId blocked when listing is PENDING
 *  6. location/locationId allowed when listing is DRAFT/REJECTED
 *  7. Happy path → updateAd called with server context, 200
 *  8. updateAd throws → forwarded to next()
 *  9. Multiple locked fields → all errors returned in one response
 */

// ─── Mocks (MUST be declared before any imports) ─────────────────────────────

const mockGetSingleParam = jest.fn();
const mockGetAndVerifyOwnedListing = jest.fn();
const mockCollectImmutableFieldErrors = jest.fn();
const mockHasOwnField = jest.fn();
const mockUpdateAd = jest.fn();
const mockSendSuccessResponse = jest.fn();
const mockSendErrorResponse = jest.fn();

jest.mock('../../utils/requestParams', () => ({
    getSingleParam: (...args: unknown[]) => mockGetSingleParam(...args),
}));

jest.mock('../../utils/controllerUtils', () => ({
    getAndVerifyOwnedListing: (...args: unknown[]) => mockGetAndVerifyOwnedListing(...args),
}));

jest.mock('@esparex/core/utils/immutableFieldErrors', () => ({
    collectImmutableFieldErrors: (...args: unknown[]) => mockCollectImmutableFieldErrors(...args),
    hasOwnField: (obj: Record<string, unknown>, field: string) => mockHasOwnField(obj, field),
}));

jest.mock('@esparex/core/domains/listings/application/mutations/AdMutationService', () => ({
    updateAd: (...args: unknown[]) => mockUpdateAd(...args),
}));

jest.mock('../../utils/respond', () => ({
    sendSuccessResponse: (...args: unknown[]) => mockSendSuccessResponse(...args),
}));

jest.mock('../../utils/errorResponse', () => ({
    sendErrorResponse: (...args: unknown[]) => mockSendErrorResponse(...args),
}));

const mockListingStatus = { LIVE: 'live', PENDING: 'pending', DRAFT: 'draft', REJECTED: 'rejected', EXPIRED: 'expired' };

jest.mock('@esparex/shared', () => {
    const original = jest.requireActual('@esparex/shared');
    return {
        ...original,
        LISTING_STATUS: mockListingStatus,
        LISTING_STATUS_VALUES: Object.values(mockListingStatus),
    };
});

// ─── Imports ──────────────────────────────────────────────────────────────────

import type { Request, Response, NextFunction } from 'express';
import { editListing } from '../../controllers/listing/editListing.controller';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const USER_ID = '65f0a1b2c3d4e5f6a7b8c9d1';
const LISTING_ID = '65f0a1b2c3d4e5f6a7b8c9d0';

const makeReq = (overrides: Partial<{
    user: unknown;
    body: Record<string, unknown>;
    params: Record<string, string>;
    listing: unknown;
}> = {}): Request => ({
    user: { _id: USER_ID, role: 'user' },
    body: { title: 'Updated title', price: 45000 },
    params: { id: LISTING_ID },
    // Controllers still reading Mongo documents need _id alongside the domain id.
    listing: { id: LISTING_ID, _id: LISTING_ID, status: 'draft', listingType: 'ad' },
    ...overrides,
} as any);

const makeRes = (): Response => {
    const res = {} as Response;
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
};

const makeNext = (): NextFunction => jest.fn();

// ─── Tests ────────────────────────────────────────────────────────────────────

export {
    mockGetSingleParam,
    LISTING_ID,
    mockCollectImmutableFieldErrors,
    mockHasOwnField,
    mockUpdateAd,
    makeReq,
    makeRes,
    makeNext,
    editListing,
    mockSendErrorResponse,
    mockSendSuccessResponse,
    USER_ID
};
