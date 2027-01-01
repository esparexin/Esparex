import { runExpireAdsJob } from '../jobs/expireAds.job';
import { runWithDistributedJobLock } from '../utils/distributedJobLock';
import { releaseLock } from '../utils/schedulerLockClient';
import { runHomeFeedWarmupJob } from '../jobs/homeFeedWarmup.job';
import { RECOMMENDED_REDIS_EVICTION_POLICY } from '../utils/redisCache/constants';

const mockRedis = { status: 'ready', set: jest.fn(), eval: jest.fn() };
jest.mock('../config/redis', () => ({ __esModule: true, get default() { return mockRedis; } }));
jest.mock('../domains/discovery', () => ({
    warmHomeFeedCache: async () => { throw new Error('cache failed'); }
}));

jest.mock('../domains/listings/application/lifecycle/AdStatusService', () => ({
    expireBoosts: async () => { throw new Error('boost failed'); }
}));
jest.mock('../domains/listings/application/lifecycle/ListingExpiryService', () => ({
    ListingExpiryService: {
        runSweep: async () => new Promise(resolve => setTimeout(resolve, 100)),
        sweepExpiredSpotlights: async () => 0
    }
}));

describe('scheduler leases', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        mockRedis.status = 'ready';
        mockRedis.set.mockReset().mockResolvedValue('OK');
        mockRedis.eval.mockReset().mockResolvedValue(1);
    });
    afterEach(() => { jest.useRealTimers(); });

    it('requires atomic release and never deletes a replacement lock', async () => {
        const nonAtomicClient = { status: 'ready', get: async () => 'owner', del: jest.fn() };
        await releaseLock(nonAtomicClient, 'test', 'owner');
        expect(nonAtomicClient.del).not.toHaveBeenCalled();
    });

    it('fails closed by default and skips contention', async () => {
        const runner = jest.fn();
        mockRedis.status = 'end';
        await runWithDistributedJobLock('test', { ttlMs: 90 }, runner);
        mockRedis.status = 'ready';
        mockRedis.set.mockResolvedValue(null);
        await runWithDistributedJobLock('test', { ttlMs: 90 }, runner);
        expect(runner).not.toHaveBeenCalled();
    });

    it('renews while owned and stops after losing ownership', async () => {
        mockRedis.eval.mockResolvedValueOnce(1).mockResolvedValueOnce(0);
        const task = runWithDistributedJobLock('test', { ttlMs: 90 }, async () => {
            await new Promise(resolve => setTimeout(resolve, 120));
        });
        await jest.advanceTimersByTimeAsync(120);
        await task;
        const [key, token] = mockRedis.set.mock.calls[0];
        expect(mockRedis.eval).toHaveBeenCalledWith(expect.stringContaining('PEXPIRE'), 1, key, token, 90);
        expect(mockRedis.eval).toHaveBeenCalledTimes(3);
        expect(jest.getTimerCount()).toBe(0);
    });

    it('keeps the lock until sibling sweeps settle after a failure', async () => {
        const result = expect(runExpireAdsJob()).rejects.toThrow('boost failed');
        await jest.advanceTimersByTimeAsync(50);
        expect(mockRedis.eval).not.toHaveBeenCalled();
        await jest.advanceTimersByTimeAsync(50);
        await result;
        expect(mockRedis.eval).toHaveBeenCalledTimes(1);
    });

    it('reports acquisition failure separately from contention', async () => {
        mockRedis.set.mockRejectedValueOnce(new Error('offline'));
        await expect(runHomeFeedWarmupJob()).rejects.toThrow('Redis lock unavailable');
        mockRedis.set.mockResolvedValueOnce(null);
        await expect(runHomeFeedWarmupJob()).resolves.toBeUndefined();
    });

    it('propagates worker failures and releases once', async () => {
        await expect(runHomeFeedWarmupJob()).rejects.toThrow('cache failed');
        await jest.advanceTimersByTimeAsync(0);
        expect(mockRedis.eval).toHaveBeenCalledTimes(1);
        expect(jest.getTimerCount()).toBe(0);
    });

    it('recommends preserving queue data under memory pressure', () => {
        expect(RECOMMENDED_REDIS_EVICTION_POLICY).toBe('noeviction');
    });
});
