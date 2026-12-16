// Local API checks and optional Next.js frontend. Never pass API credentials to Next.
const assert = require('node:assert/strict');
const { execFile, spawn } = require('node:child_process');
const { promisify } = require('node:util');
const path = require('node:path');
const host = '127.0.0.1';
const webOrigin = port => 'http://' + host + ':' + port;

const photoDir = home => path.join(home, 'photos');

async function seedFixtures() {
    const fixture = require.resolve('../../backend/api/scripts/ensure-listing-smoke-fixtures.ts');
    await promisify(execFile)(process.execPath, ['-r', require.resolve('tsx/cjs'), fixture, '--local-stage'], { timeout: 25000 });
    const { Ad, Category, BrandModel, Model, Location } = require('../../core/dist');
    const city = await Location.findOne({ name: 'Hyderabad', level: 'city' }).orFail();
    assert.equal(await Ad.countDocuments({ 'location.locationId': city._id }), 3);
    const category = await Category.findOne({ slug: 'smoke-fixture-category' }).orFail();
    const brand = await BrandModel.findOne({ slug: 'stage-mobile', categoryIds: category._id }).orFail();
    await Model.findOne({ slug: 'stage-one', brandId: brand._id, categoryIds: category._id }).orFail();
    process.send('seeded');
}

function startWeb(port, env, webPort) {
    const app = webOrigin(webPort);
    const { API_V1_BASE_PATH } = require('../../shared/dist');
    const api = 'http://' + host + ':' + port;
    return spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'dev', '-H', host, '-p', webPort], {
        cwd: path.resolve(__dirname, '../../apps/web'), stdio: 'inherit',
        env: {
            ...env, STAGE_PHOTO_DIR: photoDir(env.HOME), NEXT_PUBLIC_APP_ENV: 'local', NEXT_PUBLIC_APP_URL: app,
            NEXT_PUBLIC_API_URL: api + API_V1_BASE_PATH, BACKEND_INTERNAL_URL: api,
            NEXT_TELEMETRY_DISABLED: '1', SKIP_ENV_VALIDATION: 'false',
            NEXT_PUBLIC_LOCAL_DEV_AUTH: 'false', NEXT_PUBLIC_PROD_RISK_OVERRIDE: 'false',
            BYPASS_POST_AD_QUOTA_CHECK: 'false',
            ...Object.fromEntries(['API_KEY', 'AUTH_DOMAIN', 'PROJECT_ID', 'STORAGE_BUCKET',
                'MESSAGING_SENDER_ID', 'APP_ID', 'VAPID_KEY', 'MEASUREMENT_ID']
                .map(key => ['NEXT_PUBLIC_FIREBASE_' + key, ''])),
        },
    });
}

async function publicApi() {
    const web = process.argv.includes('--web');
    if (web) {
        const app = webOrigin(process.env.STAGE_WEB_PORT);
        Object.assign(process.env, { CORS_ORIGIN: app, FRONTEND_URL: app, FRONTEND_INTERNAL_URL: app });
        const dir = photoDir(process.cwd());
        await require('node:fs/promises').mkdir(dir, { mode: 0o700 });
        process.env.STAGE_PHOTO_DIR = dir;
    }
    const { bootstrap, startListener, shutdownServer } = require('../../backend/api/dist/server');
    const { Ad, getUserConnection, getAdminConnection, redis } = require('../../core/dist');
    const { API_V1_BASE_PATH, USER_ROUTES } = require('../../shared/dist');
    const { shouldRunSchedulers } = await bootstrap();
    assert.equal(shouldRunSchedulers, false);
    for (const [conn, own, other] of [[getUserConnection(), 'stage_user', 'stage_admin'],
        [getAdminConnection(), 'stage_admin', 'stage_user']]) {
        assert.equal(conn.name, own);
        await conn.db.listCollections().toArray();
        await assert.rejects(conn.getClient().db(other).listCollections().toArray(), { code: 13 });
    }
    assert.equal(Ad.db, getUserConnection());
    await Ad.createIndexes();
    process.send('mongo');
    assert.match(await redis.info('server'), new RegExp('^process_id:' + process.env.STAGE_REDIS_PID + '\\r?$', 'm'));
    assert.equal(await redis.ping(), 'PONG');
    const Redis = require('ioredis');
    const anonymous = new Redis({ host, port: Number(new URL(process.env.REDIS_URL).port),
        enableReadyCheck: false, retryStrategy: () => null });
    try { await assert.rejects(anonymous.ping(), /NOAUTH/); } finally { anonymous.disconnect(); }
    process.send('redis');
    if (web) await seedFixtures();
    const server = await startListener(host);
    assert.equal(server.address().address, host);
    const base = 'http://' + host + ':' + server.address().port + API_V1_BASE_PATH;
    const keyword = USER_ROUTES.LISTINGS + '?q=battery';
    const city = USER_ROUTES.LOCATIONS + '?q=Hyderabad';
    for (const route of [USER_ROUTES.HEALTH, USER_ROUTES.HOME_FEED, keyword, city]) {
        const response = await fetch(base + '/' + route, { redirect: 'error', signal: AbortSignal.timeout(10000) });
        assert.equal(response.status, 200, route + ' status ' + response.status);
        const data = await response.json();
        assert.equal(data.success, true, route);
        if (web && route === USER_ROUTES.HOME_FEED) assert.equal(data.data.ads.length, 3);
        if (web && route === keyword) assert.match(data.data[0].title, /Mobile Battery/);
        if (web && route === city) assert.ok(data.data.length > 0);
        if (route === USER_ROUTES.HEALTH) {
            assert.equal(data.services.mongo, 'healthy');
            assert.equal(data.services.redis, 'healthy');
            assert.equal(data.services.queue, 'disabled');
            assert.equal(data.services.worker, 'skipped');
        }
    }
    const stop = process.argv.includes('--serve') && new Promise(resolve => {
        for (const event of ['message', 'SIGINT', 'SIGTERM', 'disconnect']) process.on(event, resolve);
    });
    await new Promise(resolve => process.send('verified', resolve));
    if (stop) await stop;
    await shutdownServer(server, false);
}

if (process.send && process.env.STAGE_MONGO_PID) {
    publicApi().then(() => process.exit(0), () => process.exit(1));
} else {
    const { run } = require('./payment-worker-stage.cjs');
    run({ entry: __filename, startWeb: process.argv.includes('--api-only') ? undefined : startWeb })
        .catch(error => { console.error(error.message); process.exitCode = 1; });
}
