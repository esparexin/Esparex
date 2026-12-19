import {
    closeRedisClients,
    getRedisClientByRole,
    shouldDisableRedis,
} from './redis';

export const redisFactory = {
    app: () => getRedisClientByRole('app'),
    pub: () => getRedisClientByRole('pub'),
    sub: () => getRedisClientByRole('sub'),
    bull: () => getRedisClientByRole('bull'),
    worker: () => getRedisClientByRole('worker'),
    health: () => getRedisClientByRole('health'),
};

export { closeRedisClients, shouldDisableRedis };
