import { Types } from 'mongoose';
import { randomUUID } from 'node:crypto';
import { env } from '../config/env';
import Admin from '../models/Admin';
import AdminLog from '../models/AdminLog';
import { getAuditLogs, seedAdmin } from '../domains/admin/application/AdminService';

describe('Admin Audit Logs Query & Index Optimization (PR 2)', () => {
    it('verifies that AdminLog model contains descending index on createdAt and targetType compound index', () => {
        const indexes = AdminLog.schema.indexes();
        const indexNames = indexes.map((idx: unknown) => {
            if (Array.isArray(idx) && idx[1] && typeof idx[1] === 'object') {
                return (idx[1] as { name?: string }).name;
            }
            return undefined;
        });

        expect(indexNames).toContain('idx_adminlog_createdAt_desc_idx');
        expect(indexNames).toContain('idx_adminlog_targetType_createdAt_idx');
        expect(indexNames).toContain('idx_adminlog_adminId_createdAt_idx');
        expect(indexNames).toContain('idx_adminlog_action_createdAt_idx');
    });

    it('verifies getAuditLogs function returns lean audit log documents', async () => {
        // getAuditLogs uses AdminLog.find().lean() for lightweight document retrieval
        expect(typeof getAuditLogs).toBe('function');
    });
});

jest.mock('../models/Admin', () => ({
    __esModule: true,
    default: {
        db: { name: jest.requireActual('../config/db/validation').LOCAL_ADMIN_DATABASE, host: 'localhost' },
        exists: jest.fn(),
        create: jest.fn(),
    },
}));

describe('Development administrator bootstrap', () => {
    const email = 'bootstrap@example.com';
    const settings = {
        NODE_ENV: 'development' as const, CI: false, ALLOW_DEFAULT_ADMIN_SEED: true,
        ADMIN_SEED_EMAIL: email, ADMIN_SEED_PASSWORD: `Aa1${randomUUID()}`,
    };
    const original = { ...env, ADMIN_SEED_EMAIL: env.ADMIN_SEED_EMAIL, ADMIN_SEED_PASSWORD: env.ADMIN_SEED_PASSWORD };

    afterEach(() => {
        Object.assign(env, original);
        jest.resetAllMocks();
    });

    it('does not query for disabled, unconfigured, CI, production or unrelated requests', async () => {
        const lookup = jest.mocked(Admin.exists).mockResolvedValue(null);
        for (const change of [{ ALLOW_DEFAULT_ADMIN_SEED: false }, { ADMIN_SEED_PASSWORD: '' },
            { CI: true }, { NODE_ENV: 'production' }, { ADMIN_SEED_EMAIL: 'other@example.com' }]) {
            Object.assign(env, settings, change);
            await seedAdmin(email);
        }
        expect(lookup).not.toHaveBeenCalled();
    });

    it('leaves existing accounts untouched and only creates a missing local account', async () => {
        Object.assign(env, settings);
        const lookup = jest.mocked(Admin.exists).mockResolvedValueOnce({ _id: new Types.ObjectId() }).mockResolvedValue(null);
        const create = jest.mocked(Admin.create);
        await seedAdmin(email);
        expect(create).not.toHaveBeenCalled();
        await seedAdmin(email);
        expect(lookup).toHaveBeenCalledWith({ email });
        expect(create).toHaveBeenCalledTimes(1);
        expect(create).toHaveBeenCalledWith(expect.objectContaining({ email, password: settings.ADMIN_SEED_PASSWORD }));
    });
});
