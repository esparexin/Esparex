import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getAdsPage, getMyListings, getMyListingsStats, deleteListing as deleteAd, repostListing } from "@/lib/api/user/listings";
import { apiClient } from '@/lib/api/client';
import { fetchUserApiJson } from '@/lib/api/user/server';
import { EsparexError, ErrorCategory, ErrorSeverity } from "@/lib/errorHandler";
import { LISTING_TYPE } from "@esparex/contracts";
// We mock the API Client since it's the layer right below our ads api service
vi.mock('@/lib/api/client', () => {
    return {
        apiClient: {
            get: vi.fn(),
            delete: vi.fn(),
            post: vi.fn()
        }
    };
});

vi.mock('@/lib/api/user/server', () => {
    return {
        fetchUserApiJson: vi.fn(),
    };
});

describe('MyAds API Regression Tests', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(fetchUserApiJson).mockReset();
    });

    describe('Test 1 — Unauthorized error propagates from getMyListings', () => {
        it('should reject with the structured API error, not a generic wrapper', async () => {
            const networkError = new EsparexError({
                code: 5001,
                category: ErrorCategory.NETWORK,
                severity: ErrorSeverity.MEDIUM,
                userMessage: 'Unauthorized',
                technicalMessage: 'Unauthorized test error',
                context: { statusCode: 401 }
            });

            vi.mocked(apiClient.get).mockRejectedValueOnce(networkError);

            await expect(getMyListings('ad')).rejects.toThrow('Unauthorized');
        });
    });

    describe('Test 2 — Delete Success', () => {
        it('should consider delete successful when API returns success:true with data:null', async () => {
            // Simulate the backend HTTP response resolution structure handled by interceptors mapping to `apiClient` return
            vi.mocked(apiClient.delete).mockResolvedValueOnce({
                success: true,
                data: null
            });

            const result = await deleteAd('ad-123');
            expect(result).toBe(true);
        });

        it('accepts an empty 204 and rejects an unconfirmed deletion', async () => {
            const remove = vi.mocked(apiClient.delete);
            remove.mockResolvedValueOnce('');
            await expect(deleteAd('ad-123')).resolves.toBe(true);
            for (const result of [false, { success: false }, { success: true, data: false }]) {
                remove.mockResolvedValueOnce(result);
                await expect(deleteAd('ad-123')).rejects.toThrow();
            }
        });

        it('should route service deletes to the unified listings endpoint', async () => {
            vi.mocked(apiClient.delete).mockResolvedValueOnce({
                success: true,
                data: null
            });

            const result = await deleteAd('svc-123', LISTING_TYPE.SERVICE);
            expect(result).toBe(true);
            expect(apiClient.delete).toHaveBeenCalledWith('listings/svc-123', { silent: true, maxRetries: 0 });
        });
    });

    describe('Test 3 — getMyListings Payload', () => {
        it('should extract ads successfully from wrapped shape payload', async () => {
            const fakeDate = new Date().toISOString();
            vi.mocked(apiClient.get).mockResolvedValueOnce({
                success: true,
                data: [
                    { _id: 'ad-xyz', title: 'Macbook', price: 1500, createdAt: fakeDate }
                ],
                pagination: { page: 1, limit: 10 }
            });

            const result = await getMyListings('ad');
            expect(result.data).toHaveLength(1);
            expect(result.data[0]?.id).toBe('ad-xyz');
            expect(result.data[0]?.title).toBe('Macbook');
        });
    });

    describe('Test 4 — Unified MyListings Payload', () => {
        it('should extract items from paginated data envelopes shaped as { items, pagination }', async () => {
            const fakeDate = new Date().toISOString();
            vi.mocked(apiClient.get).mockResolvedValueOnce({
                success: true,
                data: {
                    items: [
                        { _id: 'ad-unified', title: 'iPhone 15', price: 75000, createdAt: fakeDate, status: 'live' }
                    ],
                    pagination: { page: 1, limit: 20, total: 1, hasMore: false }
                }
            });

            const result = await getMyListings('ad', 'live');
            expect(result.data).toHaveLength(1);
            expect(result.data[0]?.id).toBe('ad-unified');
            expect(result.pagination.total).toBe(1);
        });

        it('should route spare-part reposts to the spare-part endpoint', async () => {
            vi.mocked(apiClient.post).mockResolvedValueOnce({
                success: true,
                data: { ok: true }
            });

            const result = await repostListing('part-123', LISTING_TYPE.SPARE_PART);
            expect(result).toBe(true);
            expect(apiClient.post).toHaveBeenCalledWith(
                'listings/part-123/repost',
                undefined,
                { silent: true }
            );
        });

        it('should load listing stats from the unified listings status counts endpoint', async () => {
            vi.mocked(apiClient.get)
                .mockResolvedValueOnce({
                    success: true,
                    data: { live: 1, pending: 0, expired: 0 }
                })
                .mockResolvedValueOnce({
                    success: true,
                    data: { live: 0, pending: 2, expired: 0 }
                })
                .mockResolvedValueOnce({
                    success: true,
                    data: { live: 0, pending: 0, expired: 0 }
                });

            const stats = await getMyListingsStats();
            expect(stats.ad?.live).toBe(1);
            expect(stats.service?.pending).toBe(2);
            expect(apiClient.get).toHaveBeenCalledWith('listings/my/status-counts?listingType=ad');
            expect(apiClient.get).toHaveBeenCalledWith('listings/my/status-counts?listingType=service');
            expect(apiClient.get).toHaveBeenCalledWith('listings/my/status-counts?listingType=spare_part');
        });
    });

    describe('Test 5 — Public Browse Pagination', () => {
        it('should derive hasMore from total when the endpoint omits it in page mode', async () => {
            const fakeDate = new Date().toISOString();
            vi.mocked(fetchUserApiJson).mockResolvedValueOnce({
                success: true,
                data: [
                    { _id: 'ad-page-1', title: 'Samsung S24', price: 80000, createdAt: fakeDate, status: 'live' }
                ],
                pagination: { page: 1, limit: 20, total: 21 }
            });

            const result = await getAdsPage({ page: 1, limit: 20 });
            expect(result.pagination.hasMore).toBe(true);
            expect(result.pagination.total).toBe(21);
        });

        it('should read standardized nested pagination envelopes for browse endpoints', async () => {
            const fakeDate = new Date().toISOString();
            vi.mocked(fetchUserApiJson).mockResolvedValueOnce({
                success: true,
                data: {
                    items: [
                        { _id: 'part-xyz', title: 'Display Combo', price: 4500, createdAt: fakeDate, status: 'live' }
                    ],
                    pagination: { page: 1, limit: 20, total: 1, hasMore: false }
                }
            });

            const result = await getAdsPage({ page: 1, limit: 20 });
            expect(result.data).toHaveLength(1);
            expect(result.data[0]?.id).toBe('part-xyz');
            expect(result.pagination.page).toBe(1);
            expect(result.pagination.hasMore).toBe(false);
        });
    });

    describe('Test 6 — Edge Case Coverage', () => {
        it('should handle unpaginated array payloads gracefully even when expecting pagination', async () => {
            const fakeDate = new Date().toISOString();
            vi.mocked(apiClient.get).mockResolvedValueOnce({
                success: true,
                data: [
                    { _id: 'ad-unpaginated', title: 'Unexpected Shape', price: 10, createdAt: fakeDate }
                ]
                // Missing pagination envelope!
            });

            const result = await getMyListings('ad');
            expect(result.data).toHaveLength(1);
            expect(result.data[0]?.id).toBe('ad-unpaginated');
            expect(result.pagination).toBeDefined();
            // Should fallback to default pagination safely
            expect(result.pagination.total).toBe(0); 
            expect(result.pagination.hasMore).toBe(false);
        });

        it('should handle API errors during repostListing correctly', async () => {
            const networkError = new EsparexError({
                code: 5002,
                category: ErrorCategory.NETWORK,
                severity: ErrorSeverity.MEDIUM,
                userMessage: 'Failed to repost',
                technicalMessage: 'Rate limited',
            });

            vi.mocked(apiClient.post).mockRejectedValueOnce(networkError);

            await expect(repostListing('part-456', LISTING_TYPE.SPARE_PART)).rejects.toThrow('Rate limited');
        });
    });
});
