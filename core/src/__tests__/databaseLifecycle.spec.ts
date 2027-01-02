import { isolateTestDatabases } from '../../../tests/databaseEnvironment';
import mongoose from 'mongoose';
import { getUserConnection, getAdminConnection } from '../config/db';
import { resetConnectionCaches } from '../config/db/cache';

it('keeps registered model bindings on both connections through bootstrap retry', async () => {
    const user = getUserConnection();
    const admin = getAdminConnection();
    const listing = user.model('TestListing', new mongoose.Schema({}));
    const log = admin.model('TestLog', new mongoose.Schema({}));
    await resetConnectionCaches(false);
    expect(getUserConnection()).toBe(listing.db);
    expect(getAdminConnection()).toBe(log.db);
});

it('discards inherited deployment targets before loading database clients', () => {
    const inherited: NodeJS.ProcessEnv = {
        NODE_ENV: 'production', ALLOW_DB_CONNECT: 'true', ALLOW_REDIS: 'true',
        MONGODB_URI: 'mongodb://user.invalid/live', ADMIN_MONGODB_URI: 'mongodb://admin.invalid/live',
        REDIS_URL: 'rediss://cache.invalid', REDIS_SENTINEL_HOSTS: 'cache.invalid:26379'
    };
    isolateTestDatabases(inherited);
    expect(inherited).toEqual({
        NODE_ENV: 'test', ALLOW_DB_CONNECT: 'false', ALLOW_REDIS: 'false',
        MONGODB_URI: 'mongodb://localhost:27017/esparex_test',
        ADMIN_MONGODB_URI: 'mongodb://localhost:27017/esparex_admin_test',
        REDIS_URL: 'redis://localhost:6379'
    });
});
