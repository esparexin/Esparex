/**
 * Disposable local staging. Build core and backend API first. Needs mongod and redis-server on PATH.
 * Never loads the application's environment or submits jobs. No external service arguments.
 */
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


async function freePort() {
    const server = net.createServer();
    server.listen(0, host);
    await once(server, 'listening');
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
    const mongo = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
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

async function run() {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'esparex-stage-'));
    const children = new Set();
    const options = { cwd: dir, env: { PATH: process.env.PATH, HOME: dir }, stdio: 'ignore' };
    function track(child) {
        children.add(child);
        child.on('exit', () => children.delete(child));
        child.on('error', error => console.error(error.message));
        return child;
    }
    const abort = () => { for (const child of children) child.kill('SIGTERM'); };
    process.once('SIGINT', abort);
    process.once('SIGTERM', abort);
    try {
        const mongoPort = await freePort();
        const mongo = track(spawn('mongod', ['--bind_ip', host, '--port', String(mongoPort),
            '--dbpath', dir, '--replSet', 'workerStage', '--nounixsocket', '--wiredTigerCacheSizeGB', '0.25'], options));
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
        for (const [db, role] of ['setup', 'api', 'scheduler', 'worker'].entries()) {
            assert.ok(mongo.pid && redis.pid && children.has(mongo) && children.has(redis));
            const child = track(fork(__filename, [], {
                cwd: dir, env: { ...env, REDIS_URL: env.REDIS_URL + '/' + db, PROCESS_ROLE: role }, execArgv: [], timeout: 35000,
            }));
            let verified = false;
            child.on('message', message => {
                if (message !== 'verified') return;
                verified = true;
                if (role === 'worker') child.kill('SIGTERM');
            });
            const [code] = await once(child, 'exit');
            assert.ok(verified, role + ' exited before verification');
            assert.equal(code, 0, role + ' probe failed');
        }
    } finally {
        const exits = [...children].filter(child => child.pid).map(child => once(child, 'exit'));
        abort();
        await Promise.all(exits);
        await fs.rm(dir, { recursive: true, force: true });
    }
}

if (process.send && process.env.STAGE_MONGO_PID) {
    probe().then(() => process.exit(0), error => { console.error(error.message); process.exit(1); });
} else {
    run().catch(error => { console.error(error.message); process.exitCode = 1; });
}
