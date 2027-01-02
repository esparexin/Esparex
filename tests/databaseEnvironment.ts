// Jest must never inherit application data stores. Integration fixtures bind explicitly after setup.
export function isolateTestDatabases(target: NodeJS.ProcessEnv): void {
    target.NODE_ENV = 'test';
    target.ALLOW_DB_CONNECT = 'false';
    target.ALLOW_REDIS = 'false';
    target.MONGODB_URI = 'mongodb://localhost:27017/esparex_test';
    target.ADMIN_MONGODB_URI = 'mongodb://localhost:27017/esparex_admin_test';
    target.REDIS_URL = 'redis://localhost:6379';
    for (const key of ['REDIS_HOST', 'REDIS_USERNAME', 'REDIS_PASSWORD', 'REDIS_SENTINEL_HOSTS', 'REDIS_SENTINEL_MASTER']) {
        delete target[key];
    }
}
