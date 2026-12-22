import { EventEmitter } from 'node:events';
import { registerWorkerDiagnostics } from '../../workers/workerDiagnostics';
import { createWorkerRecovery } from '../../workers/workerRecovery';
import { publishWorkerHeartbeat } from '../../utils/workerStatus';
import { Worker } from 'bullmq';
import { env } from '../../config/env';
import { startPaymentWorker } from '../../workers/paymentWorker';
import { processSuccessfulPayment } from '../../domains/payments/application/PaymentProcessingService';

jest.mock('../../config/env', () => ({ env: { PROCESS_ROLE: 'worker' } }));
jest.mock('../../queues/redisConnection', () => ({
    shouldDisableQueueConnection: false, redisConnection: {},
}));
jest.mock('../../domains/payments/application/PaymentProcessingService', () => ({
    processSuccessfulPayment: jest.fn(),
}));
jest.mock('../../queues/deadLetterQueue', () => ({ enqueueDeadLetter: jest.fn() }));
jest.mock('../../utils/logger', () => ({ error: jest.fn() }));
jest.mock('../../workers/workerRecovery', () => ({ createWorkerRecovery: jest.fn() }));
jest.mock('../../workers/queueFailures', () => ({}));
jest.mock('../../config/sentry', () => ({}));
jest.mock('../../utils/metrics', () => ({
    workerStatusGauge: { labels: () => ({ set: jest.fn() }) },
}));
jest.mock('../../utils/workerStatus', () => ({
    setLocalWorkerStatus: jest.fn(), publishWorkerHeartbeat: jest.fn(),
}));
jest.mock('../../utils/reliabilityContext', () => ({}));

describe('Payment worker ownership', () => {
    it('does not construct a worker when imported even in a worker process', () => {
        expect(Worker).not.toHaveBeenCalled();
    });

    it.each(['api', 'scheduler'] as const)('rejects explicit startup in %s', role => {
        env.PROCESS_ROLE = role;
        expect(startPaymentWorker()).toBeUndefined();
        expect(Worker).not.toHaveBeenCalled();
    });

    it('requires an enabled queue connection', () => {
        env.PROCESS_ROLE = 'worker';
        const connection = jest.requireMock('../../queues/redisConnection');
        connection.shouldDisableQueueConnection = true;
        try {
            expect(startPaymentWorker()).toBeUndefined();
            expect(Worker).not.toHaveBeenCalled();
        } finally {
            connection.shouldDisableQueueConnection = false;
        }
    });

    it('keeps signed captures queued during the production financial hold', () => {
        env.PROCESS_ROLE = 'worker';
        jest.replaceProperty(process, 'env', { ...process.env, NODE_ENV: 'production' });
        try {
            expect(startPaymentWorker()).toBeUndefined();
            expect(Worker).not.toHaveBeenCalled();
        } finally {
            jest.restoreAllMocks();
        }
    });

    it('creates exactly one consumer and preserves queue settings and failure listeners', () => {
        env.PROCESS_ROLE = 'worker';
        const first = startPaymentWorker();
        expect(first).toBeDefined();
        expect(startPaymentWorker()).toBe(first);
        expect(Worker).toHaveBeenCalledTimes(1);
        expect(Worker).toHaveBeenCalledWith('payment-events', expect.any(Function),
            expect.objectContaining({ concurrency: 5 }));
        expect(first?.on).toHaveBeenCalledWith('failed', expect.any(Function));
        expect(first?.on).toHaveBeenCalledWith('error', expect.any(Function));
        expect(processSuccessfulPayment).not.toHaveBeenCalled();
    });
});

it.each([true, false])('only schedules recovery for unexpected exits (planned=%s)', planned => {
    const worker = new EventEmitter();
    const recover = jest.fn();
    jest.mocked(createWorkerRecovery).mockReturnValue({
        resetRecoveryCounters: jest.fn(), scheduleWorkerAutoRecovery: recover,
    });
    registerWorkerDiagnostics('PaymentWorker', 'payment-events', worker as Worker, () => planned);
    worker.emit('closed');
    expect(publishWorkerHeartbeat).toHaveBeenLastCalledWith('PaymentWorker', 'down',
        { queueName: 'payment-events', reason: 'closed' });
    expect(recover).toHaveBeenCalledTimes(planned ? 0 : 1);
});
