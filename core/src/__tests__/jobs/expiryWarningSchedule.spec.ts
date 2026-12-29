const mockSchedules = jest.fn();
const mockUpsert = jest.fn();
jest.mock('bullmq', () => ({ Queue: jest.fn(() => ({
    getJobSchedulers: mockSchedules,
    upsertJobScheduler: mockUpsert,
})) }));
jest.mock('../../queues/redisConnection', () => ({ shouldDisableQueueConnection: false, redisConnection: {} }));
jest.mock('../../queues/deadLetterQueue', () => ({}));
jest.mock('../../domains/analytics/application/services/AuditService', () => ({}));
import { scheduleExpiryWarningJob } from '../../jobs/expiryWarningSchedule';

const name = 'proactive_expiry_warning';
const pattern = '0 8 * * *';
const prior = { key: 'prior-schedule', name, pattern };

beforeEach(() => jest.clearAllMocks());

it.each([undefined, prior])('preserves daily delivery and trace with schedule %j', async current => {
    mockSchedules.mockResolvedValue(current ? [current] : []);
    await scheduleExpiryWarningJob('trace');
    expect(mockUpsert).toHaveBeenCalledWith(current?.key ?? name, { pattern }, {
        name,
        data: { _trace: { requestId: expect.any(String), userId: 'trace' } },
        opts: { removeOnComplete: true, removeOnFail: 1000 },
    });
});

it('does not overwrite ambiguous schedules', async () => {
    for (const rows of [[prior, prior], [{ ...prior, pattern: '0 9 * * *' }]]) {
        mockSchedules.mockResolvedValue(rows);
        await expect(scheduleExpiryWarningJob('trace')).rejects.toThrow('Unexpected expiry warning schedule');
    }
    expect(mockUpsert).not.toHaveBeenCalled();
});
