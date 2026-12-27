import { withTimeout } from '../operationTimeout';
import { client, isConnected, cacheMetrics } from './config';

type ScanOptions = { count?: number; maxKeys?: number; deadline?: number };

function command<T>(run: () => Promise<T>, deadline?: number) {
    if (!isConnected) throw new Error('Redis disconnected');
    if (deadline === undefined) return run();
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new Error('Invalidation deadline elapsed');
    return withTimeout(run, remaining, 'Redis invalidation');
}

export const scanKeysByPattern = async (pattern: string, options: ScanOptions = {}): Promise<string[]> => {
    if (!isConnected && !options.deadline) return [];
    const count = Math.max(10, options.count ?? 200);
    const maxKeys = Math.max(1, options.maxKeys ?? Number.MAX_SAFE_INTEGER);
    const collected: string[] = [];
    let cursor = '0';
    try {
        do {
            const [next, batch] = await command(
                () => client.scan(cursor, 'MATCH', pattern, 'COUNT', count), options.deadline
            );
            if (!/^\d+$/.test(next) || !Array.isArray(batch)) throw new Error('Invalid SCAN response');
            collected.push(...batch);
            cursor = next;
            if (collected.length >= maxKeys) return collected.slice(0, maxKeys);
        } while (cursor !== '0');
    } catch (error) {
        cacheMetrics.errors++;
        if (options.deadline) throw error;
        return [];
    }
    return collected;
};

export const clearCachePattern = async (pattern: string, options: ScanOptions = {}): Promise<number> => {
    const keys = await scanKeysByPattern(pattern, options);
    let deleted = 0;
    for (let i = 0; i < keys.length; i += 500) {
        const chunk = keys.slice(i, i + 500);
        try {
            deleted += await command(() => client.del(...chunk), options.deadline);
        } catch (error) {
            cacheMetrics.errors++;
            if (options.deadline) throw error;
        }
    }
    return deleted;
};
