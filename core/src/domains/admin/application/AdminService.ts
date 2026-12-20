import { isLoopbackHost } from '../../../utils/cookieDomain';
import Admin, { IAdmin } from '../../../models/Admin';
import type { Types } from 'mongoose';
import AdminLog from '../../../models/AdminLog';
import { Role, USER_STATUS } from '@esparex/contracts';
import logger from '../../../utils/logger';
import { env } from '../../../config/env';
import { escapeRegExp } from '../../../utils/stringUtils';
import { requireObjectId } from '../../../utils/idUtils';
import { LOCAL_ADMIN_DATABASE } from '../../../config/db/validation';
import { normalizeRole } from '../../../utils/roleNormalization';

export const seedAdmin = async (email: string) => {
    if (env.NODE_ENV !== 'development' || env.CI || !env.ALLOW_DEFAULT_ADMIN_SEED) return;
    if (!env.ADMIN_SEED_EMAIL || email !== env.ADMIN_SEED_EMAIL || !env.ADMIN_SEED_PASSWORD) return;
    if (Admin.db.name !== LOCAL_ADMIN_DATABASE || !isLoopbackHost(Admin.db.host)) {
        logger.warn('Skipping development seed outside the local admin database');
        return;
    }

    // Login must never reactivate an account or overwrite its credentials.
    if (await Admin.exists({ email })) return;
    try {
        await Admin.create({
            firstName: 'Super',
            lastName: 'Admin',
            email,
            password: env.ADMIN_SEED_PASSWORD,
            role: Role.SUPER_ADMIN,
            status: USER_STATUS.LIVE,
        });
    } catch {
        // Another request can win the unique email race. Continue normal authentication.
        logger.warn('Development administrator was not created');
    }
};

export const getAuditLogs = async (
    filters: { 
        q?: unknown;
        action?: unknown; 
        targetType?: unknown; 
        adminId?: unknown; 
        requestId?: unknown; 
        correlationId?: unknown; 
    },
    skip: number,
    limit: number
) => {
    const query: Record<string, unknown> & { $and?: unknown[] } = {};
    if (filters.action && filters.action !== 'all') query.action = { $eq: String(filters.action) };
    if (filters.targetType && filters.targetType !== 'all') query.targetType = { $eq: String(filters.targetType) };
    if (filters.adminId && filters.adminId !== 'all') query.adminId = { $eq: String(filters.adminId) };
    if (filters.requestId) query['metadata.requestId'] = { $eq: String(filters.requestId) };
    if (filters.correlationId) query['metadata.correlationId'] = { $eq: String(filters.correlationId) };

    const normalizedQuery = typeof filters.q === 'string' ? filters.q.trim() : '';
    if (normalizedQuery) {
        const safeSearch = escapeRegExp(normalizedQuery);
        const adminMatches = await Admin.find({
            $or: [
                { firstName: { $regex: safeSearch, $options: 'i' } },
                { lastName: { $regex: safeSearch, $options: 'i' } },
                { email: { $regex: safeSearch, $options: 'i' } },
            ],
        }).select('_id').limit(50).lean();

        const searchConditions: Record<string, unknown>[] = [
            { action: { $regex: safeSearch, $options: 'i' } },
            { targetType: { $regex: safeSearch, $options: 'i' } },
            { targetId: { $regex: safeSearch, $options: 'i' } },
            { ipAddress: { $regex: safeSearch, $options: 'i' } },
            { userAgent: { $regex: safeSearch, $options: 'i' } },
            { 'metadata.requestId': { $regex: safeSearch, $options: 'i' } },
            { 'metadata.correlationId': { $regex: safeSearch, $options: 'i' } },
        ];

        if (adminMatches.length > 0) {
            searchConditions.push({ adminId: { $in: adminMatches.map((admin) => admin._id) } });
        }

        query.$and = [
            ...(Array.isArray(query.$and) ? query.$and : []),
            { $or: searchConditions },
        ];
    }

    const [logs, total] = await Promise.all([
        AdminLog.find(query as Record<string, unknown>)
            .skip(skip)
            .limit(limit)
            .populate('adminId', 'firstName lastName email')
            .sort({ createdAt: -1 })
            .lean(),
        AdminLog.countDocuments(query as Record<string, unknown>),
    ]);
    return { logs, total };
};


export const getAdminWithTwoFactor = async (adminId: string) => {
    return Admin.findById(adminId).select('+twoFactorSecret +twoFactorEnabled');
};

export const saveAdmin = async (admin: IAdmin) => {
    return admin.save();
};

export const findAdminByEmailForAuth = async (email: string) => {
    return Admin.findOne({ email });
};

export const findAdminByResetToken = async (resetPasswordToken: string) => {
    return Admin.findOne({
        resetPasswordToken,
        resetPasswordExpire: { $gt: Date.now() },
    });
};

export const ADMIN_MAX_LOGIN_ATTEMPTS = 5;
export const ADMIN_LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

export const recordFailedAdminLogin = async (adminId: string | Types.ObjectId) => {
    const id = requireObjectId(adminId, 'adminId');
    const admin = await Admin.findById(id).select('failedLoginAttempts lockUntil');
    if (!admin) return;

    const currentAttempts = (admin.failedLoginAttempts || 0) + 1;
    const update: Record<string, unknown> = {
        failedLoginAttempts: currentAttempts,
    };

    if (currentAttempts >= ADMIN_MAX_LOGIN_ATTEMPTS) {
        update.lockUntil = new Date(Date.now() + ADMIN_LOCKOUT_DURATION_MS);
        update.failedLoginAttempts = 0; // Reset counter once locked
        logger.warn('🛡️ Admin account temporarily locked due to excessive failed logins', {
            adminId: id.toString(),
            lockUntil: update.lockUntil,
        });
    }

    await Admin.updateOne({ _id: id }, { $set: update });
};

export const resetAdminFailedLoginAttempts = async (adminId: string | Types.ObjectId) => {
    const id = requireObjectId(adminId, 'adminId');
    await Admin.updateOne(
        { _id: id },
        {
            $set: {
                failedLoginAttempts: 0,
                lockUntil: null,
            },
        }
    );
};

export const findAdminForLogin = async (email: string) => {
    return Admin.findOne({ email }).select('+password +twoFactorSecret');
};

export const updateAdminLastLogin = async (id: string | { toString(): string }) => {
    return Admin.updateOne(
        { _id: requireObjectId(id, 'adminId') },
        {
            $set: {
                lastLogin: new Date(),
                failedLoginAttempts: 0,
                lockUntil: null,
            },
        }
    );
};

export const getAdminProfileById = async (adminId: unknown) => {
    const admin = await Admin.findById(adminId as string | Types.ObjectId).lean<IAdmin>();
    if (admin && admin.role) {
        return {
            ...admin,
            role: normalizeRole(admin.role),
        };
    }
    return admin;
};
