/**
 * Unit tests for engagement.controller.ts
 *
 * Endpoints:
 *   GET /api/v1/listings/:id/view  → incrementListingView
 *   GET /api/v1/listings/:id/phone → getListingPhone
 *
 * Coverage goals:
 *
 * incrementListingView:
 *   1. Valid ObjectId → AdEngagementService.incrementAdViewByFilter called with _id filter
 *   2. Slug (non-ObjectId) → called with seoSlug filter
 *   3. Missing :id → early return
 *   4. Service result forwarded via sendSuccessResponse
 *   5. Service throws → forwarded to next()
 *
 * getListingPhone:
 *   6. Success → sendSuccessResponse with result
 *   7. error=HIDDEN → 403 PHONE_HIDDEN
 *   8. error=REQUEST_REQUIRED → 403 PHONE_REQUEST_REQUIRED
 *   9. error=Listing not found → 404
 *   10. Unknown error string → 404 with error message
 *   11. result is null → 404 fallback
 *   12. requester id forwarded from req.user._id
 *   13. ip and user-agent forwarded as metadata
 *   14. Service throws → forwarded to next()
 */

// ─── Mocks (MUST be declared before any imports) ─────────────────────────────

const mockGetSingleParam = jest.fn();
const mockIncrementAdViewByFilter = jest.fn();
const mockGetSellerPhone = jest.fn();
const mockSendSuccessResponse = jest.fn();
const mockSendErrorResponse = jest.fn();

jest.mock('../../utils/requestParams', () => ({
    getSingleParam: (...args: unknown[]) => mockGetSingleParam(...args),
}));

jest.mock('@esparex/core', () => ({
    ...jest.requireActual('@esparex/core'),
    AdEngagementService: {
        incrementAdViewByFilter: (...args: unknown[]) => mockIncrementAdViewByFilter(...args),
    },
}));

jest.mock('@esparex/core/domains/communications', () => ({
    getSellerPhone: (...args: unknown[]) => mockGetSellerPhone(...args),
}));

jest.mock('../../utils/respond', () => ({
    sendSuccessResponse: (...args: unknown[]) => mockSendSuccessResponse(...args),
}));

jest.mock('../../utils/errorResponse', () => ({
    sendErrorResponse: (...args: unknown[]) => mockSendErrorResponse(...args),
}));

jest.mock('../../middleware/authMiddleware', () => ({
    extractUser: jest.fn((_req: unknown, _res: unknown, next: () => void) => next()),
    protect: jest.fn((_req: unknown, _res: unknown, next: () => void) => next()),
}));

// ─── Imports ──────────────────────────────────────────────────────────────────

import type { Request, Response, NextFunction } from 'express';
import { incrementListingView, getListingPhone } from '../../controllers/listing/engagement.controller';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const VALID_OBJECT_ID = '65f0a1b2c3d4e5f6a7b8c9d0';
const USER_ID = '65f0a1b2c3d4e5f6a7b8c9d1';

const makeViewReq = (idOrSlug: string, userAgent = 'TestAgent/1.0'): Request => ({
    user: { _id: USER_ID },
    params: { id: idOrSlug },
    headers: { 'user-agent': userAgent },
    ip: '127.0.0.1',
    socket: { remoteAddress: '127.0.0.1' },
} as any);

const makePhoneReq = (overrides: Partial<{
    user: unknown;
    params: Record<string, string>;
    headers: Record<string, string>;
    ip: string;
}> = {}): Request => ({
    user: { _id: USER_ID },
    params: { id: VALID_OBJECT_ID },
    headers: { 'user-agent': 'TestAgent/1.0' },
    ip: '203.0.113.5',
    socket: { remoteAddress: '203.0.113.5' },
    ...overrides,
} as any);

const makeRes = (): Response => {
    const res = {} as Response;
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
};

const makeNext = (): NextFunction => jest.fn();

// ─── incrementListingView ─────────────────────────────────────────────────────

export {
    mockGetSingleParam,
    VALID_OBJECT_ID,
    mockIncrementAdViewByFilter,
    makeViewReq,
    makeRes,
    makeNext,
    incrementListingView,
    mockSendSuccessResponse,
    mockGetSellerPhone,
    makePhoneReq,
    getListingPhone,
    mockSendErrorResponse
};
