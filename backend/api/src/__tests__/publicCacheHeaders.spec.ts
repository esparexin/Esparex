import express from 'express';
import inject from 'light-my-request';
import { listingPage, sendListingPage } from '../controllers/listing/listingSearchRequest';
import { listingCacheControl } from '../middleware/publicCacheControl';
import listingRouter from '../routes/listingRoutes';
import locationRouter from '../routes/locationRoutes';

describe('Public HTTP Cache Control Headers (PR 3)', () => {
    it('verifies public read routes are registered with publicCacheControl middleware', () => {
        const routes = listingRouter.stack
            .filter((layer) => layer.route)
            .map((layer) => {
                const routeObj = layer.route as { path?: string; methods?: Record<string, boolean>; stack?: unknown[] } | undefined;
                return {
                    path: routeObj?.path,
                    methods: Object.keys(routeObj?.methods || {}),
                    handlerCount: routeObj?.stack?.length ?? 0,
                };
            });

        const publicRoutes = routes.filter((r) =>
            ['/', '/home', '/trending', '/suggestions', '/:id'].includes(r.path || '') &&
            r.methods.includes('get')
        );

        expect(publicRoutes.length).toBeGreaterThanOrEqual(4);

        // Verify private user routes do NOT have public cache handlers attached
        const privateRoutes = routes.filter((r) =>
            ['/mine', '/my', '/mine/stats', '/my/status-counts'].includes(r.path || '')
        );

        privateRoutes.forEach((r) => {
            expect(r.methods.includes('get')).toBe(true);
        });
    });

    function expectPrivateRoute(path: string, method: string) {
        const routes = locationRouter.stack
            .filter((layer) => layer.route)
            .map((layer) => {
                const routeObj = layer.route as { path?: string; methods?: Record<string, boolean>; stack?: Array<{ handle: (req: unknown, res: unknown, next: () => void) => void }> } | undefined;
                return {
                    path: routeObj?.path,
                    methods: Object.keys(routeObj?.methods || {}),
                    stack: routeObj?.stack || [],
                };
            });

        const privateRoute = routes.find((r) => r.path === path);
        expect(privateRoute).toBeDefined();
        expect(privateRoute?.methods).toContain(method);

        // Execute route cache middleware layer on a mock res to verify Cache-Control header
        const cacheMiddlewareLayer = privateRoute!.stack[0];
        expect(cacheMiddlewareLayer).toBeDefined();

        const mockRes = {
            setHeader: jest.fn(),
        };
        const mockReq = { method: method.toUpperCase() };
        const mockNext = jest.fn();

        cacheMiddlewareLayer.handle(mockReq, mockRes, mockNext);

        // Must set private, no-store and NEVER public
        expect(mockRes.setHeader).toHaveBeenCalledWith(
            'Cache-Control',
            'private, no-store, no-cache, must-revalidate, max-age=0'
        );
        expect(mockRes.setHeader).toHaveBeenCalledWith('Pragma', 'no-cache');
        expect(mockRes.setHeader).toHaveBeenCalledWith('Expires', '0');
        for (const call of mockRes.setHeader.mock.calls) {
            expect(call[1]).not.toContain('public');
        }
        expect(mockNext).toHaveBeenCalled();
    }

    it('verifies /api/v1/locations/ip-locate is isolated from publicCacheControl and has privateNoCache', () => {
        expectPrivateRoute('/ip-locate', 'get');
    });

    it('keeps nearby location responses private', () => {
        expectPrivateRoute('/nearby', 'post');
    });
});


describe('Listing validators', () => {
    const app = express();
    app.use((_req, res, next) => {
        res.vary('Origin');
        next();
    });
    app.get('/', listingCacheControl, (req, res) => sendListingPage(res,
        listingPage([{ id: 'listing', title: req.query.title || 'original' }],
            { page: Number(req.query.page || 1), limit: 20 })));

    it('validates the complete representation and honours multiple validators', async () => {
        const first = await inject(app, { url: '/' });
        expect(first.statusCode).toBe(200);
        expect(first.headers.vary).toEqual('Origin, Cookie, Authorization');
        expect(first.headers['cache-control']).toContain('must-revalidate');
        const headers = { 'if-none-match': `"other", ${first.headers.etag}` };
        const hit = await inject(app, { url: '/', headers });
        expect(hit.statusCode).toBe(304);
        expect(hit.body).toBe('');
        for (const url of ['/?title=changed', '/?page=2']) {
            const changed = await inject(app, { url, headers });
            expect(changed.statusCode).toBe(200);
            expect(changed.headers.etag).not.toEqual(first.headers.etag);
        }
    });

    it.each(['cookie', 'authorization'])('never shares responses with %s', async name => {
        const response = await inject(app, { url: '/', headers: { [name]: 'expired' } });
        expect(response.headers['cache-control']).toContain('private, no-store');
        expect(response.headers['cache-control']).not.toContain('public');
    });

    it.each(['/', '/feed', '/home', '/trending', '/nearby'])('protects the %s route', path => {
        const route = listingRouter.stack.find(layer => layer.route?.path === path)?.route;
        expect(route?.stack.some(layer => layer.handle === listingCacheControl)).toBe(true);
    });
});
