import type { Connection } from 'mongoose';
import logger from '../../utils/logger';

/* ======================================================
   GLOBAL CACHE (HMR / NODEMON SAFE)
====================================================== */

interface ConnectionCache {
    conn: Connection | null;
    isReady: boolean;
}

const globalWithMongoose = global as typeof globalThis & {
    mongooseUserCache?: ConnectionCache;
    mongooseAdminCache?: ConnectionCache;
};

if (!globalWithMongoose.mongooseUserCache) {
    globalWithMongoose.mongooseUserCache = { conn: null, isReady: false };
}

if (!globalWithMongoose.mongooseAdminCache) {
    globalWithMongoose.mongooseAdminCache = { conn: null, isReady: false };
}

export const userCache = globalWithMongoose.mongooseUserCache;
export const adminCache = globalWithMongoose.mongooseAdminCache;

const closeConnectionForRetry = async (conn: Connection | null): Promise<void> => {
    if (!conn) return;
    try {
        await conn.close(true);
    } catch (error) {
        logger.warn('Failed closing Mongo connection during retry reset', {
            error: error instanceof Error ? error.message : String(error),
        });
    }
};

export const resetConnectionCaches = async (isUnified: boolean): Promise<void> => {
    await Promise.all([
        closeConnectionForRetry(userCache.conn),
        isUnified ? Promise.resolve() : closeConnectionForRetry(adminCache.conn),
    ]);
    // Reopen these instances so module-level models keep their connection bindings.
    userCache.isReady = false;
    adminCache.isReady = false;
};
