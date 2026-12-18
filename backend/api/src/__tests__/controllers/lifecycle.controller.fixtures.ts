/**
 * Unit tests for lifecycle.controller.ts — uncovered functions
 *
 * Existing coverage (from ported specs):
 *   ✅ repostListing  — listingRepost.spec.ts
 *   ✅ deactivateListing — requireOwnedService.spec.ts
 *
 * New coverage here:
 *   markListingSold  (4 cases)
 *   deleteListing    (3 cases)
 *   promoteListing   (5 cases)
 */

// ─── Mocks (MUST be declared before any imports) ─────────────────────────────

const mockGetAndVerifyOwnedListing = jest.fn();
const mockMutateStatus = jest.fn();
const mockCanPromote = jest.fn();
const mockSendSuccessResponse = jest.fn();
const mockSendErrorResponse = jest.fn();

jest.mock('../../utils/controllerUtils', () => ({
    getAndVerifyOwnedListing: (...args: unknown[]) => mockGetAndVerifyOwnedListing(...args),
}));

jest.mock('@esparex/core/domains/listings/application/lifecycle/StatusMutationService', () => ({
    mutateStatus: (...args: unknown[]) => mockMutateStatus(...args),
}));

jest.mock('@esparex/core/domains/listings/application/mutations/AdMutationService', () => ({
    repostAd: jest.fn(),
}));

// P0-1: the controller now routes through the single boosts-domain applyPromotion.
const mockApplyPromotion = jest.fn();
jest.mock('@esparex/core/domains/boosts', () => ({
    PromotionPolicyService: {
        validatePromotionEligibility: (...args: unknown[]) => mockCanPromote(...args),
    },
    applyPromotion: (...args: unknown[]) => mockApplyPromotion(...args),
}));

jest.mock('../../utils/respond', () => ({
    sendSuccessResponse: (...args: unknown[]) => mockSendSuccessResponse(...args),
}));

jest.mock('../../utils/errorResponse', () => ({
    sendErrorResponse: (...args: unknown[]) => mockSendErrorResponse(...args),
}));

const mockListingStatus = { LIVE: 'live', SOLD: 'sold', PENDING: 'pending', DRAFT: 'draft', DELETED: 'deleted' };

jest.mock('@esparex/shared', () => {
    const original = jest.requireActual('@esparex/shared');
    return {
        ...original,
        LISTING_STATUS: mockListingStatus,
        LISTING_STATUS_VALUES: Object.values(mockListingStatus),
        ACTOR_TYPE: { USER: 'USER', ADMIN: 'ADMIN' },
    };
});

jest.mock('../../utils/requestParams', () => ({
    getSingleParam: jest.fn(),
}));

// ─── Imports ──────────────────────────────────────────────────────────────────

import type { Request, Response, NextFunction } from 'express';
import {
    markListingSold,
    deleteListing,
    promoteListing,
} from '../../controllers/listing/lifecycle.controller';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const USER_ID = '65f0a1b2c3d4e5f6a7b8c9d1';
const LISTING_ID = '65f0a1b2c3d4e5f6a7b8c9d0';

const makeReq = (overrides: Partial<{
    user: unknown;
    body: Record<string, unknown>;
    params: Record<string, string>;
    headers: Record<string, string>;
    ip: string;
    listing: unknown;
}> = {}): Request => ({
    user: { _id: USER_ID, role: 'user' },
    body: {},
    params: { id: LISTING_ID },
    headers: { 'user-agent': 'TestAgent/1.0' },
    ip: '127.0.0.1',
    // Controllers still reading Mongo documents need _id alongside the domain id.
    listing: { id: LISTING_ID, _id: LISTING_ID, status: 'live', listingType: 'ad' },
    ...overrides,
} as any);

const makeRes = (): Response => {
    const res = {} as Response;
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    res.end = jest.fn().mockReturnValue(res);
    return res;
};

const makeNext = (): NextFunction => jest.fn();

const liveListing = () => ({ id: LISTING_ID, _id: LISTING_ID, status: 'live', listingType: 'ad' });

// ─── markListingSold ──────────────────────────────────────────────────────────

export {
    mockMutateStatus,
    LISTING_ID,
    makeReq,
    makeRes,
    makeNext,
    markListingSold,
    mockSendErrorResponse,
    USER_ID,
    mockSendSuccessResponse,
    deleteListing,
    mockCanPromote,
    mockApplyPromotion,
    promoteListing
};
