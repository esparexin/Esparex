import { deleteSmartAlert } from '../../controllers/smartAlert/smartAlertMutationController';
import { deleteSmartAlertMutation } from '@esparex/core/domains/notifications';
import { toAlertContract } from '../../utils/smartAlertHelpers';
import express from 'express';
import inject from 'light-my-request';
import { SmartAlertDeleteEnvelopeSchema, SmartAlertListEnvelopeSchema, adminImportResponseSchema, SmartAlertLogsEnvelopeSchema, catalogRequestResponses, errorEnvelopeSchema, paginatedEnvelopeSchema, successEnvelopeSchema } from '@esparex/contracts';
import { respond, sendPaginatedResponse, sendSuccessResponse } from '../../utils/respond';
import { sendErrorResponse } from '../../utils/errorResponse';

jest.mock('@esparex/core/domains/notifications', () => ({ deleteSmartAlertMutation: jest.fn() }));

describe('serialized API envelopes', () => {
    const app = express();
    app.get('/empty', (_req, res) => sendPaginatedResponse(res, { items: [], total: 0, page: 1, limit: 10 }));
    app.get('/items', (_req, res) => sendPaginatedResponse(res, { items: [{ _id: 'one' }], total: 2, page: 1, limit: 1 }));
    app.get('/invalid', (_req, res) => {
        expect(() => sendPaginatedResponse(res, { items: [], total: 0, page: 1, limit: 0 })).toThrow('Invalid server response');
        expect(res.headersSent).toBe(false);
        res.end();
    });
    app.get('/deleted', (_req, res) => sendSuccessResponse(res, null, 'Deleted'));
    app.get('/replay', (req, res) => sendErrorResponse(req, res, 200, 'Event already processed'));

    it('serializes user alert records without erasing falsy values or nullable location IDs', () => {
        const createdAt = new Date();
        const alert = toAlertContract({
            _id: 'alert', name: '', isActive: false, totalMatches: 0, radiusKm: null, createdAt,
            criteria: { minPrice: 0, maxPrice: null, keywords: '', locationId: null, condition: 'used' },
        });
        expect(JSON.parse(JSON.stringify(alert))).toMatchObject({
            id: 'alert', name: '', isActive: false, totalMatches: 0, createdAt: createdAt.toISOString(),
            criteria: { minPrice: 0, keywords: '', locationId: null, condition: 'used' },
        });
        expect(alert.radiusKm).toBeUndefined();
        expect(alert.criteria?.maxPrice).toBeUndefined();
        expect(() => toAlertContract({ name: 'missing ID' })).toThrow();
    });

    it('validates serialized alert envelopes before writing any success', async () => {
        app.get('/alerts', (_req, res) => {
            const data = [{ _id: 'alert', isActive: false, totalMatches: 0 }];
            expect(() => respond({ success: false, data }, SmartAlertListEnvelopeSchema)).toThrow('Invalid server response');
            expect(() => respond({ success: true, data, quota: null }, SmartAlertListEnvelopeSchema)).toThrow('Invalid server response');
            expect(() => respond({ success: true, data: { id: 'alert', deleted: false } }, SmartAlertDeleteEnvelopeSchema))
                .toThrow('Invalid server response');
            expect(res.headersSent).toBe(false);
            res.json(respond({ success: true, data }, SmartAlertListEnvelopeSchema));
        });
        const response = await inject(app, { method: 'GET', url: '/alerts' });
        expect(response.json()).toEqual({ success: true, data: [{ id: 'alert', isActive: false, totalMatches: 0 }] });
    });

    it('rejects invalid deletion receipts and preserves valid messages at the endpoint', async () => {
        app.delete('/alerts/:id', deleteSmartAlert);
        const remove = () => inject(app, { method: 'DELETE', url: '/alerts/one' });
        jest.mocked(deleteSmartAlertMutation)
            .mockResolvedValueOnce({ id: 'one', deleted: false })
            .mockResolvedValueOnce({ id: 'one', deleted: true });
        const failure = await remove();
        expect(failure.statusCode).toBe(500);
        expect(errorEnvelopeSchema.parse(failure.json())).toMatchObject({ code: 'INVALID_SERVER_RESPONSE' });
        const success = await remove();
        expect(SmartAlertDeleteEnvelopeSchema.parse(success.json())).toEqual({
            success: true, message: 'Alert deleted successfully', data: { id: 'one', deleted: true },
        });
    });

    it('checks import totals before sending a partial success', async () => {
        const data = { success: 2, failed: 1, errors: ['Missing category'] };
        app.get('/imports', (_req, res) => {
            const options = { schema: adminImportResponseSchema };
            expect(() => sendSuccessResponse(res, { ...data, failed: -1 }, options)).toThrow('Invalid server response');
            expect(res.headersSent).toBe(false);
            sendSuccessResponse(res, data, options);
        });
        const response = await inject(app, { method: 'GET', url: '/imports' });
        expect(adminImportResponseSchema.parse(response.json()).data).toEqual(data);
    });

    it('validates serialized catalog records before sending data', async () => {
        const createdAt = new Date();
        const item = {
            _id: 'request', requestType: 'brand', categoryId: 'category', requestedBy: 'user',
            requestedName: 'Acme', canonicalName: 'acme', slug: 'acme', status: 'pending',
            adminNotes: null, createdAt, updatedAt: createdAt,
        };
        app.get('/requests', (_req, res) => sendPaginatedResponse(res,
            { items: [item], total: 1, page: 1, limit: 20 }, catalogRequestResponses.list));
        const response = await inject(app, { method: 'GET', url: '/requests' });
        const result = catalogRequestResponses.list.parse(response.json());
        expect(result.data.items).toMatchObject([{ id: 'request', createdAt: createdAt.toISOString(), adminNotes: null }]);
        app.get('/bad-request', (_req, res) => {
            const send = () => sendSuccessResponse(res, { ...item, listingId: null }, { schema: catalogRequestResponses.detail });
            expect(send).toThrow('Invalid server response');
            expect(res.headersSent).toBe(false);
            res.end();
        });
        expect((await inject(app, { method: 'GET', url: '/bad-request' })).payload).toBe('');
    });

    it('validates delivery references and nested pagination after serialization', async () => {
        const schema = SmartAlertLogsEnvelopeSchema;
        const deliveredAt = new Date();
        const pagination = { page: 1, limit: 10, total: 2, totalPages: 1 };
        const item = {
            _id: 'log', deliveredAt, alertId: { _id: 'alert', name: '', criteria: { minPrice: 0 } },
            adId: { _id: 'ad', title: 'Phone', price: 0, status: 'active' },
        };
        app.get('/logs', (_req, res) => {
            const invalid = { ...item, adId: { ...item.adId, location: null } };
            expect(() => sendSuccessResponse(res, { items: [invalid], pagination }, { schema })).toThrow('Invalid server response');
            expect(res.headersSent).toBe(false);
            const items = [item, { _id: 'old', alertId: 'removed', adId: 'ad', deliveredAt }];
            sendSuccessResponse(res, { items, pagination }, { schema });
        });
        const response = await inject(app, { method: 'GET', url: '/logs' });
        const { data } = schema.parse(response.json());
        expect(data.pagination).toEqual(pagination);
        expect(data.items).toMatchObject([
            { id: 'log', alertId: { id: 'alert' }, adId: { id: 'ad', price: 0 }, deliveredAt: deliveredAt.toISOString() },
            { id: 'old', alertId: 'removed' },
        ]);
    });

    it('serializes IDs before returning verified page metadata', async () => {
        const response = await inject(app, { method: 'GET', url: '/items' });
        const result = paginatedEnvelopeSchema.parse(response.json());
        expect(result.data.items).toEqual([{ id: 'one' }]);
        expect(result.meta.pagination).toEqual({ page: 1, limit: 1, total: 2, pages: 2, totalPages: 2, hasMore: true });
    });

    it('accepts zero pages but rejects invalid pagination and missing data', async () => {
        const invalid = await inject(app, { method: 'GET', url: '/invalid' });
        expect(invalid.payload).toBe('');
        const response = await inject(app, { method: 'GET', url: '/empty' });
        const result = paginatedEnvelopeSchema.parse(response.json());
        expect(result.meta.pagination).toMatchObject({ totalPages: 0, hasMore: false });
        const pagination = { ...result.meta.pagination, limit: 0 };
        expect(() => paginatedEnvelopeSchema.parse({ ...result, meta: { ...result.meta, pagination } })).toThrow();
        expect(() => successEnvelopeSchema.parse({ ...result, data: undefined })).toThrow();
    });

    it('preserves explicit null success data and payment replay acknowledgements', async () => {
        const deleted = await inject(app, { method: 'GET', url: '/deleted' });
        expect(successEnvelopeSchema.parse(deleted.json())).toMatchObject({ data: null, message: 'Deleted' });
        const replay = await inject(app, { method: 'GET', url: '/replay' });
        expect(replay.statusCode).toBe(200);
        expect(errorEnvelopeSchema.parse(replay.json()).error).toBe('Event already processed');
    });
});
