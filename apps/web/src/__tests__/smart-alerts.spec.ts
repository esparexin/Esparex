import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createSmartAlert, deleteSmartAlert, fetchSmartAlerts, fetchSmartAlertMatches, fetchSmartAlertQuota, fetchSmartAlertsWithQuota } from "@/lib/api/user/smartAlerts";
import { mapAlertToListItem } from '@/hooks/smartAlertHelpers';
import { removeSavedSearch } from "@/lib/api/user/savedSearches";
import { apiClient } from '@/lib/api/client';

vi.mock('@/lib/api/client', () => ({
    apiClient: {
        get: vi.fn(),
        post: vi.fn(),
        delete: vi.fn(),
        patch: vi.fn(),
    },
}));

describe('SmartAlerts API Tests', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('does not accept failed envelopes with otherwise valid records', async () => {
        const alert = { id: 'old', isActive: false };
        vi.mocked(apiClient.get).mockResolvedValueOnce({ success: false, data: [alert] });
        vi.mocked(apiClient.post).mockResolvedValueOnce({ success: false, data: alert });
        await expect(fetchSmartAlerts()).rejects.toThrow();
        await expect(createSmartAlert({ name: 'Phones', criteria: {}, frequency: 'daily' })).resolves.toBeNull();
    });

    // ── createSmartAlert ───────────────────────────────────────────────────────

    describe('createSmartAlert', () => {
        it('returns normalized SmartAlert on success', async () => {
            vi.mocked(apiClient.post).mockResolvedValueOnce({
                success: true,
                data: { _id: 'alert-001', name: 'SUV near me', isActive: true },
            });

            const result = await createSmartAlert({
                name: 'SUV near me',
                criteria: { keywords: 'SUV' },
                frequency: 'instant',
                notificationChannels: ['email'],
            });

            expect(result).not.toBeNull();
            expect(result?.id).toBe('alert-001');
            expect(result?.name).toBe('SUV near me');
        });

        it('returns null when API response has no id', async () => {
            vi.mocked(apiClient.post).mockResolvedValueOnce({
                success: true,
                data: { name: 'No ID alert' }, // missing _id / id
            });

            const result = await createSmartAlert({
                name: 'No ID alert',
                criteria: {},
                frequency: 'instant',
                notificationChannels: [],
            });

            expect(result).toBeNull();
        });

        it('returns null when response shape is empty', async () => {
            vi.mocked(apiClient.post).mockResolvedValueOnce(null);

            const result = await createSmartAlert({
                name: 'Empty response',
                criteria: {},
                frequency: 'instant',
                notificationChannels: [],
            });

            expect(result).toBeNull();
        });

        it('propagates API errors', async () => {
            vi.mocked(apiClient.post).mockRejectedValueOnce(new Error('Network error'));

            await expect(
                createSmartAlert({ name: 'fail', criteria: {}, frequency: 'instant', notificationChannels: [] })
            ).rejects.toThrow('Network error');
        });
    });

    // ── deleteSmartAlert ───────────────────────────────────────────────────────

    describe('deleteSmartAlert', () => {
        it('resolves without throwing on success', async () => {
            vi.mocked(apiClient.delete).mockResolvedValueOnce({ success: true, data: null });

            await expect(deleteSmartAlert('alert-001')).resolves.toBeUndefined();
        });

        it('propagates API errors', async () => {
            vi.mocked(apiClient.delete).mockRejectedValueOnce(new Error('Not found'));

            await expect(deleteSmartAlert('alert-missing')).rejects.toThrow('Not found');
        });
    });

    // ── removeSavedSearch ──────────────────────────────────────────────────────

    describe('removeSavedSearch', () => {
        it('resolves without throwing on success', async () => {
            vi.mocked(apiClient.delete).mockResolvedValueOnce({ success: true, data: null });

            await expect(removeSavedSearch('search-001')).resolves.toBeUndefined();
        });

        it('propagates API errors', async () => {
            vi.mocked(apiClient.delete).mockRejectedValueOnce(new Error('Unauthorized'));

            await expect(removeSavedSearch('search-001')).rejects.toThrow('Unauthorized');
        });
    });

    // ── fetchSmartAlerts ───────────────────────────────────────────────────────

    describe('fetchSmartAlerts', () => {
        it('returns normalized list from wrapped data shape', async () => {
            vi.mocked(apiClient.get).mockResolvedValueOnce({
                success: true,
                data: [
                    { _id: 'a1', name: 'Alert 1', isActive: true },
                    { _id: 'a2', name: 'Alert 2', isActive: false },
                ],
            });

            const alerts = await fetchSmartAlerts();
            expect(alerts).toHaveLength(2);
            expect(alerts[0]?.id).toBe('a1');
            expect(alerts[1]?.id).toBe('a2');
        });

        it('maps _id to id and preserves false, zero and empty text', async () => {
            vi.mocked(apiClient.get).mockResolvedValueOnce([
                { _id: 'old', active: true, isActive: false, totalMatches: 0, name: '', criteria: { locationId: null } },
            ]);
            const alerts = await fetchSmartAlerts();
            expect(alerts.map(mapAlertToListItem)).toMatchObject([{ id: 'old', active: false, name: '', totalMatches: 0 }]);
        });

        it('returns empty array when response is empty', async () => {
            vi.mocked(apiClient.get).mockResolvedValueOnce(null);

            const alerts = await fetchSmartAlerts();
            expect(alerts).toEqual([]);
        });
    });

    // ── fetchSmartAlertMatches ─────────────────────────────────────────────────

    it('preserves zero quota values and rejects malformed quota data', async () => {
        const quota = { limit: 1, used: 1, remaining: 0, resetsAt: '2027-01-01T00:00:00Z' };
        vi.mocked(apiClient.get)
            .mockResolvedValueOnce({ success: true, data: quota })
            .mockResolvedValueOnce({ success: true, data: [], quota })
            .mockResolvedValueOnce({ success: true, data: { ...quota, remaining: null } });
        expect(await fetchSmartAlertQuota()).toEqual(quota);
        expect(await fetchSmartAlertsWithQuota()).toEqual({ alerts: [], quota });
        expect(await fetchSmartAlertQuota()).toBeNull();
    });

    describe('fetchSmartAlertMatches', () => {
        it('rejects invalid match pages instead of displaying a false empty result', async () => {
            vi.mocked(apiClient.get).mockResolvedValueOnce({
                success: true, data: { matches: [], total: 0, page: -1, limit: 4, totalPages: 1 },
            });
            await expect(fetchSmartAlertMatches()).rejects.toThrow();
        });

        it('returns paginated matches payload on success', async () => {
            vi.mocked(apiClient.get).mockResolvedValueOnce({
                success: true,
                data: {
                    matches: [
                        {
                            id: 'notif-001',
                            alertId: 'alert-001',
                            alertName: 'iPhone Alert',
                            deliveredAt: '2026-09-20T10:00:00Z',
                            isRead: false,
                            adId: 'ad-001',
                            actionUrl: '/ads/ad-001',
                            ad: {
                                id: 'ad-001',
                                title: 'iPhone 13 Pro',
                                price: 700,
                                status: 'active',
                            },
                        },
                    ],
                    total: 1,
                    page: 1,
                    limit: 4,
                    totalPages: 1,
                },
            });

            const result = await fetchSmartAlertMatches({ page: 1, limit: 4 });
            expect(result.total).toBe(1);
            expect(result.matches).toHaveLength(1);
            expect(result.matches[0]?.alertName).toBe('iPhone Alert');
            expect(result.matches[0]?.ad?.title).toBe('iPhone 13 Pro');
            expect(apiClient.get).toHaveBeenCalledWith(
                expect.stringContaining('smart-alerts/matches'),
                expect.objectContaining({ params: { page: 1, limit: 4 } })
            );
        });

        it('handles empty matches response gracefully', async () => {
            vi.mocked(apiClient.get).mockResolvedValueOnce(null);

            const result = await fetchSmartAlertMatches();
            expect(result.matches).toEqual([]);
            expect(result.total).toBe(0);
            expect(result.page).toBe(1);
            expect(result.totalPages).toBe(1);
        });
    });
});

