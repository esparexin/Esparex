import express, { type ErrorRequestHandler, type NextFunction, type Request, type Response } from 'express';
import inject from 'light-my-request';
import { createHmac } from 'node:crypto';
import { enqueuePaymentProcessing, env } from '@esparex/core';
import paymentRoutes from '../../routes/paymentRoutes';
import { createInvoice } from '../../controllers/admin/adminInvoiceCreation';

jest.mock('@esparex/core/queues/paymentQueue', () => ({ enqueuePaymentProcessing: jest.fn() }));
jest.mock('../../middleware/authMiddleware', () => ({
    protect: (_req: Request, _res: Response, next: NextFunction) => next(),
}));

const app = express();
app.use(express.json({ verify(req, _res, bytes) { Object.assign(req, { rawBody: bytes }); } }));
app.use('/payments', paymentRoutes);
app.post('/manual', createInvoice);
const errors: ErrorRequestHandler = (error, _req, res, _next) => {
    res.status(error.statusCode || 500).json({ code: error.code });
};
app.use(errors);

beforeEach(() => {
    jest.replaceProperty(process, 'env', { ...process.env, NODE_ENV: 'production' });
});
afterEach(() => { jest.restoreAllMocks(); });

it.each(['/payments/orders', '/payments/verify', '/payments/credits/renew-business', '/manual'])(
    'holds %s before gateway calls, writes or validation', async url => {
        const response = await inject(app, { method: 'POST', url, payload: {} });
        expect(response.statusCode).toBe(503);
        expect(enqueuePaymentProcessing).not.toHaveBeenCalled();
    }
);

it('retains signed callbacks, retrying failed storage without issuing benefits', async () => {
    const payload = JSON.stringify({
        event: 'payment.captured',
        payload: { payment: { entity: { id: 'pay_fixture', order_id: 'order_fixture' } } },
    });
    const signature = createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET ?? '').update(payload).digest('hex');
    const deliver = (value: string) => inject(app, {
        method: 'POST', url: '/payments/webhook', payload,
        headers: { 'content-type': 'application/json', 'x-razorpay-signature': value },
    });
    const enqueue = jest.mocked(enqueuePaymentProcessing);
    enqueue.mockRejectedValueOnce(new Error('queue unavailable'));
    expect((await deliver('invalid')).statusCode).toBe(401);
    expect(enqueue).not.toHaveBeenCalled();
    expect((await deliver(signature)).statusCode).toBe(500);
    expect((await deliver(signature)).statusCode).toBe(200);
    expect((await deliver(signature)).statusCode).toBe(200);
    expect(enqueue).toHaveBeenCalledTimes(2);
});
