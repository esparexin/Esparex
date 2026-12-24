import { serveSwaggerSpec } from '../../config/swagger';
import { routeNotFound } from '../../middleware/errorResponseContract';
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
