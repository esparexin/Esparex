/**
 * Disposable local staging. Build core and backend API first. Needs mongod and redis-server on PATH.
 * Never loads the application's environment or submits jobs. No external service arguments.
 */
const mongoOptions = require('../../core/src/config/db/driver-options.json');
const assert = require('node:assert/strict');
const { spawn, fork } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const fs = require('node:fs/promises');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');

const host = '127.0.0.1';

async function freePort(preferred = 0) {
    const server = net.createServer();
    server.listen(preferred, host);
    try { await once(server, 'listening'); } catch (error) {
        if (preferred && error.code === 'EADDRINUSE') return freePort();
        throw error;
    }
    const { port } = server.address();
    await new Promise(resolve => server.close(resolve));
    return port;
}

async function until(check, label) {
    for (let attempt = 0; attempt < 100; attempt++) {
        if (await check()) return;
        await delay(100);
    }
    throw new Error('Timed out waiting for ' + label);
}

async function checkRole(role, redis) {
    const { paymentQueue, waitForRedisReady, connectDB, closeDB, startWorkers } = require('../../core/dist');
    await Promise.all([waitForRedisReady(), paymentQueue.waitUntilReady()]);
    await delay(450);
    assert.equal(await paymentQueue.getWorkersCount(), 0, role + ' consumed at import');
    if (role === 'worker') {
        require('../../backend/api/dist/index.js');
        await until(async () => {
            const heartbeat = await redis.get('system:worker:heartbeat:PaymentWorker');
            return heartbeat && JSON.parse(heartbeat).status === 'up';
        }, 'PaymentWorker heartbeat');
    } else {
        await connectDB();
        startWorkers();
    }
    startWorkers();
    await delay(450);
    const count = await paymentQueue.getWorkersCount();
    assert.equal(count, role === 'worker' ? 1 : 0);
    assert.equal(await paymentQueue.count(), 0);
    console.log('PASS', role, 'payment workers after double start:', count, 'jobs: 0');
    if (role !== 'worker') await closeDB();
}

async function probe() {
    const { MongoClient } = require('mongodb');
    const Redis = require('ioredis');
    for (const key of ['MONGODB_URI', 'ADMIN_MONGODB_URI', 'REDIS_URL']) {
        assert.equal(new URL(process.env[key]).hostname, host);
    }
    const mongo = new MongoClient(process.env.MONGODB_URI, { ...mongoOptions, serverSelectionTimeoutMS: 10000 });
    const redis = new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 2 });
    await mongo.connect();
    const admin = mongo.db('admin');
    assert.equal((await admin.command({ serverStatus: 1 })).pid, Number(process.env.STAGE_MONGO_PID));
    assert.match(await redis.info('server'), new RegExp('^process_id:' + process.env.STAGE_REDIS_PID + '\\r?$', 'm'));
    assert.equal(await redis.dbsize(), 0);
    const role = process.env.PROCESS_ROLE;
    if (role === 'setup') {
        await admin.command({ replSetInitiate: {
            _id: 'workerStage', members: [{ _id: 0, host: new URL(process.env.MONGODB_URI).host }],
        } });
        await until(async () => (await admin.command({ hello: 1 })).isWritablePrimary, 'replica primary');
        assert.deepEqual((await admin.command({ listDatabases: 1, nameOnly: true })).databases
            .filter(db => !['admin', 'local', 'config'].includes(db.name)), []);
        console.log('PASS private MongoDB replica primary, empty authenticated Redis, verified child PIDs');
    }
    await mongo.close();
    if (role !== 'setup') await checkRole(role, redis);
    redis.disconnect();
    await new Promise(resolve => process.send('verified', resolve));
    if (role === 'worker') await new Promise(() => {});
}

async function prepareDatabases(dir, port, pid) {
    const { MongoClient } = require('mongodb');
    const uri = 'mongodb://' + host + ':' + port;
    const options = { ...mongoOptions, directConnection: true, serverSelectionTimeoutMS: 10000 };
    const setup = new MongoClient(uri, options);
    const pwd = randomBytes(32).toString('hex');
    const names = ['stage_user', 'stage_admin'];
    try {
        await setup.connect();
        assert.equal(Number(await fs.readFile(path.join(dir, 'mongod.lock'), 'utf8')), pid);
        const admin = setup.db('admin');
        await admin.command({ replSetInitiate: {
            _id: 'workerStage', members: [{ _id: 0, host: host + ':' + port }],
        } });
        await until(async () => (await admin.command({ hello: 1 })).isWritablePrimary, 'primary');
        await admin.command({ createUser: 'setup', pwd, roles: ['userAdminAnyDatabase', 'clusterMonitor'] });
        await assert.rejects(setup.db(names[0]).listCollections().toArray(), { code: 13 });
    } finally { await setup.close(); }
    const manager = new MongoClient(uri, { ...options, auth: { username: 'setup', password: pwd } });
    try {
        await manager.connect();
        assert.equal((await manager.db('admin').command({ serverStatus: 1 })).pid, pid);
        const urls = [];
        for (const name of names) {
            const password = randomBytes(32).toString('hex');
            await manager.db(name).command({ createUser: name, pwd: password, roles: ['readWrite'] });
            urls.push('mongodb://' + name + ':' + password + '@' + host + ':' + port + '/' + name + '?directConnection=true');
        }
        return { MONGODB_URI: urls[0], ADMIN_MONGODB_URI: urls[1] };
    } finally { await manager.close(); }
}

async function run({ entry = __filename, startWeb } = {}) {
    const publicMode = entry !== __filename;
    const web = Boolean(startWeb);
    const serve = publicMode && !process.argv.includes('--check');
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'esparex-stage-'));
    const children = new Set();
    // Keep stores alive through API shutdown on terminal Ctrl+C. The parent owns teardown.
    const options = { detached: serve, cwd: dir, env: { PATH: process.env.PATH, HOME: dir }, stdio: 'ignore' };
    function track(child) {
        children.add(child);
        child.on('exit', () => children.delete(child));
        child.on('error', error => console.error(error.message));
        return child;
    }
    const abort = () => { for (const child of children) child.kill('SIGTERM'); };
    if (serve) process.once('exit', abort);
    let liveApi;
    let stopping = false;
    const stop = () => {
        if (stopping) return;
        stopping = true;
        if (liveApi?.connected) liveApi.send('stop', () => {});
        else abort();
    };
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
    try {
        const mongoPort = await freePort();
        const key = path.join(dir, 'mongo.key');
        if (publicMode) await fs.writeFile(key, randomBytes(64).toString('base64'), { mode: 0o600 });
        const mongo = track(spawn('mongod', ['--bind_ip', host, '--port', String(mongoPort),
            '--dbpath', dir, ...(publicMode ? ['--keyFile', key] : []), '--replSet', 'workerStage', '--nounixsocket', '--wiredTigerCacheSizeGB', '0.25'], options));
        const redisPort = await freePort();
        const password = randomBytes(32).toString('hex');
        await fs.writeFile(path.join(dir, 'redis.conf'), [
            'bind ' + host, 'port ' + redisPort, 'requirepass ' + password, 'save ""', 'appendonly no',
        ].join('\n'), { mode: 0o600 });
        const redis = track(spawn('redis-server', ['redis.conf'], options));
        const uri = 'mongodb://' + host + ':' + mongoPort;
        const env = {
            ...options.env, NODE_ENV: 'development', ALLOW_REDIS: 'true',
            JWT_SECRET: randomBytes(48).toString('hex'), REDIS_URL: 'redis://:' + password + '@' + host + ':' + redisPort,
            MONGODB_URI: uri + '/stage_user?directConnection=true',
            ADMIN_MONGODB_URI: uri + '/stage_admin?directConnection=true',
            STAGE_MONGO_PID: String(mongo.pid), STAGE_REDIS_PID: String(redis.pid),
        };
        if (publicMode) {
            Object.assign(env, await prepareDatabases(dir, mongoPort, mongo.pid), {
                PORT: String(await freePort()), OTP_PROVIDER: 'test', ALLOW_DB_CONNECT: 'true',
                HMAC_SECRET: randomBytes(48).toString('hex'), OTP_HASH_SECRET: randomBytes(48).toString('hex'),
            });
        }
        if (web) env.STAGE_WEB_PORT = String(await freePort(3000));
        const roles = publicMode ? ['api'] : ['setup', 'api', 'scheduler', 'worker'];
        for (const [db, role] of roles.entries()) {
            assert.ok(mongo.pid && redis.pid && children.has(mongo) && children.has(redis));
            const args = publicMode ? [...(web ? ['--web'] : []), ...(serve ? ['--serve'] : [])] : [];
            const child = track(fork(entry, args, {
                ...(publicMode ? { stdio: ['ignore', 'ignore', 'ignore', 'ipc'] } : {}),
                cwd: dir, env: { ...env, REDIS_URL: env.REDIS_URL + '/' + db, PROCESS_ROLE: role }, execArgv: [], timeout: serve ? 0 : 35000,
            }));
            let verified = false;
            child.on('message', message => {
                if (message === 'seeded') console.log('PASS local listing fixtures');
                if (message === 'mongo') console.log('PASS MongoDB scoped access, anonymous and cross-database denial');
                if (message === 'redis') console.log('PASS Redis process identity, PING and anonymous denial');
                if (message !== 'verified') return;
                if (publicMode) console.log('PASS health, home feed, keyword and location requests at http://' + host + ':' + env.PORT);
                if (serve) {
                    liveApi = child;
                    if (web) {
                        const frontend = track(startWeb(env.PORT, options.env, env.STAGE_WEB_PORT));
                        frontend.once('exit', code => {
                            if (!stopping && code !== 0) process.exitCode = 1;
                            stop();
                        });
                    }
                    mongo.once('exit', stop);
                    redis.once('exit', stop);
                    console.log('Local API ready. Ctrl+C to stop and discard staging data.');
                }
                verified = true;
                if (role === 'worker') child.kill('SIGTERM');
            });
            const [code] = await once(child, 'exit');
            assert.ok(verified, role + ' exited before verification');
            assert.equal(code, 0, role + ' probe failed');
        }
    } finally {
        stopping = true;
        const exits = [...children].filter(child => child.pid).map(child => once(child, 'exit'));
        abort();
        await Promise.all(exits);
        if (serve) process.off('exit', abort);
        await fs.rm(dir, { recursive: true, force: true });
    }
}

module.exports = { run };

if (require.main === module) {
    const task = process.send && process.env.STAGE_MONGO_PID ? probe : run;
    task().then(() => process.exit(0), error => { console.error(error.message); process.exit(1); });
}
