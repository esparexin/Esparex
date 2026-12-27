import { AVAILABILITY_MEDIA_TYPE, availabilitySchema } from '@esparex/contracts';
import { API_ROUTES, API_V1_BASE_PATH } from '@esparex/shared';
import { getHealthCheckData, isDbReady } from '@esparex/core';
import rootRoutes from '../../routes/rootRoutes';
import { serveSwaggerSpec } from '../../config/swagger';
import { routeNotFound, enforceErrorResponseContract } from '../../middleware/errorResponseContract';
import express from 'express';
import inject from 'light-my-request';

it('preserves the documentation response and unmatched route envelope', async () => {
    const app = express();
    app.get('/api-docs.json', serveSwaggerSpec);
    app.use(routeNotFound);
    const docs = await inject(app, { method: 'GET', url: '/api-docs.json' });
    expect(docs.statusCode).toBe(200);
    expect(docs.json()).toMatchObject({ openapi: '3.0.0' });
    const missing = await inject(app, { method: 'GET', url: '/missing?secret=omitted' });
    expect(missing.statusCode).toBe(404);
    expect(missing.json()).toEqual({
        success: false, error: 'Route not found', method: 'GET', path: '/missing', status: 404,
    });
});

jest.mock('@esparex/core', () => ({
    ...jest.requireActual('@esparex/core'),
    isDbReady: jest.fn(),
    getHealthCheckData: jest.fn(),
    env: { ...jest.requireActual('@esparex/core').env, ALLOW_REDIS: true },
    get isConnected() { return mockConnected; },
}));
let mockConnected = true;

describe('Browser availability and monitoring', () => {
    const api = express();
    api.use(enforceErrorResponseContract);
    api.use(API_V1_BASE_PATH, rootRoutes);
    const url = API_V1_BASE_PATH + '/' + API_ROUTES.USER.HEALTH;
    const headers = { accept: AVAILABILITY_MEDIA_TYPE };

    const probe = jest.mocked(getHealthCheckData);
    const snapshot = (status: 'ok' | 'error' | 'degraded') =>
        ({ status, success: status !== 'error' } as Awaited<ReturnType<typeof getHealthCheckData>>);
    const read = async () => inject(api, { method: 'GET', url, headers });
    beforeEach(() => {
        probe.mockReset();
        jest.mocked(isDbReady).mockReturnValue(true);
        mockConnected = true;
    });

    it.each([
        [true, false, 'degraded'],
        [false, true, 'unavailable'],
    ] as const)('reports db=%s cache=%s as %s without active probes', async (db, cache, readiness) => {
        jest.mocked(isDbReady).mockReturnValue(db);
        mockConnected = cache;
        const response = await read();
        expect(response.statusCode).toBe(503);
        expect(response.headers.vary).toContain('Accept');
        expect(response.headers['cache-control']).toBe('no-store');
        expect(availabilitySchema.parse(response.json())).toEqual({ success: false, readiness });
        expect(response.json()).not.toHaveProperty('databaseHealth');
        expect(probe).not.toHaveBeenCalled();
    });

    it('coalesces concurrent requests and checks again on failure and recovery', async () => {
        let finish!: (result: ReturnType<typeof snapshot>) => void;
        probe.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
        const callers = Array.from({ length: 8 }, read);
        await new Promise(resolve => setImmediate(resolve));
        finish(snapshot('ok'));
        const responses = await Promise.all(callers);
        expect(probe).toHaveBeenCalledTimes(1);
        for (const response of responses) {
            expect(response.statusCode).toBe(200);
            expect(response.json()).toEqual({ success: true, readiness: 'ready' });
        }
        probe.mockResolvedValueOnce(snapshot('degraded')).mockResolvedValueOnce(snapshot('error'))
            .mockRejectedValueOnce(new Error('probe failed')).mockResolvedValueOnce(snapshot('ok'));
        for (const readiness of ['degraded', 'unavailable', 'unavailable', 'ready']) {
            const result = await read();
            expect(result.statusCode).toBe(readiness === 'ready' ? 200 : 503);
            expect(availabilitySchema.parse(result.json())).toEqual({ success: readiness === 'ready', readiness });
        }
    });

    it('keeps the default and explicit deep diagnostic paths including OTP status', async () => {
        probe.mockResolvedValue(snapshot('ok'));
        const normal = await inject(api, { method: 'GET', url });
        const deep = await inject(api, { method: 'GET', url: url + '?deep=true', headers });
        for (const response of [normal, deep]) {
            expect(response.statusCode).toBe(200);
            expect(response.json()).toHaveProperty('otp.status');
        }
        expect(probe.mock.calls).toEqual([[false], [true]]);
    });
});
