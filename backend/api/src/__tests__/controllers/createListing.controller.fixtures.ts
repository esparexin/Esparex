/**
 * Unit tests for createListing.controller.ts
 *
 * Strategy: mock every dependency at the module boundary so tests
 * are fast, deterministic, and isolated from DB / Redis / external services.
 *
 * Coverage goals:
 *  1. sellerId injection → rejected (400)
 *  2. Orchestrator called with server-derived sellerId, never client-supplied
 *  3. Successful creation → 201 + data
 *  4. Orchestrator returns null → forwards to next() as 500
 *  5. Orchestrator throws AppError → forwards to next()
 */

// ─── Mocks (MUST be declared before any imports) ─────────────────────────────

const mockCreateAd = jest.fn();
const mockSendSuccessResponse = jest.fn();
const mockSendErrorResponse = jest.fn();

const mockResolveCatalogRequestsForSubmission = jest.fn();
const mockLinkListingToCatalogRequests = jest.fn().mockResolvedValue(undefined);

jest.mock('@esparex/core/domains/listings/application/ad/AdOrchestrator', () => ({
    createAd: (...args: unknown[]) => mockCreateAd(...args),
}));

jest.mock('@esparex/core/domains/catalog/application/services/CatalogRequestService', () => ({
    resolveCatalogRequestsForSubmission: (...args: unknown[]) => mockResolveCatalogRequestsForSubmission(...args),
    linkListingToCatalogRequests: (...args: unknown[]) => mockLinkListingToCatalogRequests(...args),
}));

jest.mock('../../utils/respond', () => ({
    sendSuccessResponse: (...args: unknown[]) => mockSendSuccessResponse(...args),
}));

// errorResponse is dynamically imported inside the controller — mock it here
// so the dynamic import resolves to our mock during tests.
jest.mock('../../utils/errorResponse', () => ({
    sendErrorResponse: (...args: unknown[]) => mockSendErrorResponse(...args),
}));

// ─── Imports ──────────────────────────────────────────────────────────────────

import type { Request, Response, NextFunction } from 'express';
import { createListing } from '../../controllers/listing/createListing.controller';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const USER_ID = '65f0a1b2c3d4e5f6a7b8c9d0';

const makeReq = (overrides: Partial<{
    user: unknown;
    body: Record<string, unknown>;
    headers: Record<string, string>;
    ip: string;
}> = {}): Request => ({
    user: { _id: USER_ID, role: 'user' },
    body: {
        title: 'iPhone 13',
        price: 50000,
        location: {
            city: 'Guntur',
            state: 'Andhra Pradesh',
            coordinates: [80.4365, 16.3067],
        },
    },
    headers: {},
    ip: '127.0.0.1',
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
    makeReq,
    makeRes,
    makeNext,
    createListing,
    mockSendErrorResponse,
    mockCreateAd,
    USER_ID,
    mockSendSuccessResponse,
    mockResolveCatalogRequestsForSubmission,
    mockLinkListingToCatalogRequests
};
