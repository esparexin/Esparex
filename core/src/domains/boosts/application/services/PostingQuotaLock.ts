import redisClient from "../../../../config/redis";
import { AppError } from "../../../../shared-kernel/errors/AppError";
import { BusinessErrorCode } from "@esparex/contracts";

/**
 * Acquires a Redis-backed distributed lock before executing user quota operations.
 */
export async function withUserPostingLock<T>(
    userId: string,
    ttlSeconds: number,
    callback: () => Promise<T>
): Promise<T> {
    const lockKey = `lock:posting_quota:${userId}`;
    const acquired = await redisClient.set(lockKey, "locked", "EX", ttlSeconds, "NX");

    if (!acquired) {
        throw new AppError(
            "Please wait. Another request is currently consuming your posting quota.",
            429,
            BusinessErrorCode.RATE_LIMIT_EXCEEDED
        );
    }

    try {
        return await callback();
    } finally {
        await redisClient.del(lockKey);
    }
}
