import { connectDB, env, logger, shouldDisableRedis, startWorkers, waitForRedisReady } from '@esparex/core';

if (env.PROCESS_ROLE === 'worker') {
    logger.info("Initializing BullMQ Worker Process...");
    void (async () => {
        if (shouldDisableRedis) throw new Error('Worker role requires Redis queues');
        await Promise.all([
            waitForRedisReady({ context: 'worker-bootstrap' }),
            connectDB(),
        ]);
        startWorkers();
    })().catch(err => {
        logger.error("Failed to start workers", { error: err instanceof Error ? err.message : String(err) });
        process.exit(1);
    });
} else {
    logger.info("Initializing API Server Process...");
    import("./server").then(({ startServer }) => {
        void startServer();
    }).catch(err => {
        logger.error("Failed to start server", { error: err instanceof Error ? err.message : String(err) });
        process.exit(1);
    });
}
