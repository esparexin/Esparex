import express from 'express';
import inject from 'light-my-request';
import { PartialPlanPayloadSchema, PlanPayloadSchema } from '@esparex/contracts';
import { validateRequest } from '../../middleware/validateRequest';

const app = express();
app.use(express.json());
app.post('/', validateRequest(PlanPayloadSchema));
app.patch('/', validateRequest(PartialPlanPayloadSchema));
app.use((req, res) => res.json(req.body));

describe('Admin plan write boundary', () => {
    it.each([null, '', false, '0', -1, 1.5])('rejects malformed allowances (%p)', async value => {
        for (const key of ['maxAds', 'maxServices', 'maxParts', 'smartAlerts']) {
            const response = await inject(app, { method: 'PATCH', url: '/', payload: { limits: { [key]: value } } });
            expect(response.statusCode).toBe(400);
        }
    });

    it('keeps explicit zeros and omits unrelated fields on partial updates', async () => {
        const payload = { limits: { maxServices: 0, smartAlerts: 2 }, active: false };
        const response = await inject(app, { method: 'PATCH', url: '/', payload });
        expect(response.json()).toEqual(payload);
    });

    it('preserves pack credits and excludes client-controlled ownership', async () => {
        const payload = { code: 'AD_PACK', name: 'Ad pack', type: 'AD_PACK', userType: 'both', credits: 3, price: 100 };
        const response = await inject(app, { method: 'POST', url: '/', payload: { ...payload, createdByAdmin: 'client' } });
        expect(response.json()).toEqual({ ...payload, currency: 'INR' });
    });
});
