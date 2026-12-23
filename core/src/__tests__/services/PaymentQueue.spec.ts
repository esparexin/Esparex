import { enqueuePaymentProcessing, paymentQueue } from '../../queues/paymentQueue';
import { reserveQueueIdempotencySlot, releaseQueueIdempotencySlot } from '../../queues/queueIdempotency';
import { addJobWithTrace } from '../../utils/queueWrapper';

jest.mock('bullmq', () => ({ Queue: jest.fn(() => ({ getJob: jest.fn() })) }));
jest.mock('../../queues/redisConnection', () => ({
    shouldDisableQueueConnection: false,
    isQueueConnectionAvailable: () => true,
    redisConnection: {},
}));
jest.mock('../../queues/queueIdempotency', () => ({
    ...jest.requireActual('../../queues/queueIdempotency'),
    reserveQueueIdempotencySlot: jest.fn(),
    releaseQueueIdempotencySlot: jest.fn(),
}));
jest.mock('../../utils/queueWrapper', () => ({ addJobWithTrace: jest.fn() }));
jest.mock('../../utils/logger');
jest.mock('../../utils/reliabilityAlerts');

const capture = { event: 'payment.captured', gatewayPaymentId: 'pay_test' };
beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(reserveQueueIdempotencySlot).mockResolvedValue(true);
});

it.each([capture, { event: capture.event, gatewayOrderId: 'order:test' }, { event: capture.event }])(
    'keeps BullMQ IDs safe and stable for %j', async data => {
        await enqueuePaymentProcessing(data);
        await enqueuePaymentProcessing(data);
        const ids = jest.mocked(addJobWithTrace).mock.calls.map(call => call[3]?.jobId);
        expect(ids).toHaveLength(2);
        expect(ids[0]).toMatch(/^[^:]+$/);
        expect(ids[1]).toEqual(ids[0]);
    }
);

it('returns the job stored under the original colon-delimited reservation ID without enqueueing again', async () => {
    jest.mocked(reserveQueueIdempotencySlot).mockResolvedValue(false);
    const reservedJob = { id: 'payment:pay_test' };
    (paymentQueue.getJob as jest.Mock).mockResolvedValueOnce(undefined).mockResolvedValueOnce(reservedJob);
    await expect(enqueuePaymentProcessing(capture)).resolves.toBe(reservedJob);
    expect(reserveQueueIdempotencySlot).toHaveBeenCalledWith('payment-events', reservedJob.id, 86400);
    expect(paymentQueue.getJob).toHaveBeenLastCalledWith(reservedJob.id);
    expect(addJobWithTrace).not.toHaveBeenCalled();
});

it('releases the original slot when adding the job rejects asynchronously', async () => {
    jest.mocked(addJobWithTrace).mockRejectedValueOnce(new Error('offline'));
    await expect(enqueuePaymentProcessing(capture)).rejects.toThrow('offline');
    expect(releaseQueueIdempotencySlot).toHaveBeenCalledWith('payment-events', 'payment:pay_test');
});

it('does not acknowledge a reservation without a durable capture job', async () => {
    jest.mocked(reserveQueueIdempotencySlot).mockResolvedValue(false);
    await expect(enqueuePaymentProcessing(capture)).rejects.toThrow('unconfirmed');
    expect(addJobWithTrace).not.toHaveBeenCalled();
});
