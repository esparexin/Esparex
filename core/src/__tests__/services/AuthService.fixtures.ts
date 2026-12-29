/**
 * AuthService — Unit Tests
 *
 * Strategy:
 *   AuthService is the gateway to the platform. It handles identity verification
 *   via OTP, session creation, and token issuance. We focus on securing the
 *   state transitions (Login -> OTP -> Token) and enforcing account restrictions
 *   (Suspensions, Locks).
 */

// ── Mocks ────────────────────────────────────────────────────────────────────

jest.mock('../../domains/identity/application/auth/metaWhatsApp', () => ({
    dispatchOtpWhatsApp: jest.fn().mockResolvedValue(null),
}));

jest.mock('../../config/env', () => ({
    env: {
        NODE_ENV: 'test',
        JWT_SECRET: 'test-secret',
        JWT_EXPIRES_IN: '15m',
        OTP_PROVIDER: 'meta',
        USE_DEFAULT_OTP: false,
        DEV_STATIC_OTP: '123456'
    }
}));

const { OtpProvider } = jest.requireActual('@esparex/contracts');

export const mockSession = {
    inTransaction: () => true, startTransaction: jest.fn(), commitTransaction: jest.fn(), abortTransaction: jest.fn(), endSession: jest.fn(),
};
export const mockBootstrap = jest.fn();
jest.mock('../../config/db', () => ({
    getUserConnection: () => ({ startSession: async () => mockSession }),
}));
jest.mock('../../models/UserWallet', () => ({ __esModule: true, default: {} }));
jest.mock('../../models/Entitlement', () => ({
    __esModule: true, default: { create: (...args: unknown[]) => mockBootstrap(...args) },
}));

jest.mock('../../models/User', () => ({
    __esModule: true,
    default: {
        findOne: jest.fn(),
        create: jest.fn(),
        findById: jest.fn(),
    }
}));

jest.mock('../../models/Otp', () => ({
    __esModule: true,
    default: { findOne: jest.fn(), create: jest.fn(), deleteMany: jest.fn(), deleteOne: jest.fn().mockResolvedValue({ deletedCount: 1 }) }
}));
jest.mock('../../models/Plan', () => ({ __esModule: true, default: { findOne: jest.fn() } }));
jest.mock('../../models/UserPlan', () => ({ __esModule: true, default: { findOneAndUpdate: jest.fn() } }));
jest.mock('../../models/Business', () => ({ __esModule: true, default: { findOne: jest.fn() } }));

jest.mock('../../domains/identity/application/auth/auth', () => ({
    generateToken: jest.fn().mockReturnValue('mock-jwt-token'),
}));

jest.mock('../../utils/otpGenerator', () => ({
    generateSecureOtp: jest.fn().mockReturnValue('123456'),
}));

jest.mock('../../utils/otpSecurity', () => ({
    hashOtp: jest.fn((otp) => `hashed-${otp}`),
    verifyOtpHash: jest.fn((otp, hash) => hash === `hashed-${otp}`),
}));

jest.mock('../../utils/serialize', () => ({
    serializeDoc: jest.fn((doc) => doc),
}));

jest.mock('../../utils/securityMonitoring', () => ({
    recordOtpAbuseSignal: jest.fn(),
}));

// ── Imports ──────────────────────────────────────────────────────────────────

import { env } from '../../config/env';
import { AuthService } from '../../domains/identity/application/auth/AuthService';
import { generateToken } from '../../domains/identity/application/auth/auth';
import { verifyOtpHash } from '../../utils/otpSecurity';
import { Role } from '@esparex/contracts';
import { USER_STATUS } from '@esparex/contracts';

// ── Typed Mocks ──────────────────────────────────────────────────────────────

type MockModel = { default: Record<string, jest.Mock> };
const mockUserModel = jest.requireMock<MockModel>('../../models/User').default;
const mockOtpModel = jest.requireMock<MockModel>('../../models/Otp').default;
const mockPlanModel = jest.requireMock<MockModel>('../../models/Plan').default;
const mockUserPlanModel = jest.requireMock<MockModel>('../../models/UserPlan').default;
const mockBusinessModel = jest.requireMock<MockModel>('../../models/Business').default;
const mockGenerateToken = generateToken as jest.Mock;
const mockVerifyOtpHash = verifyOtpHash as jest.Mock;

// ── Shared Fixtures ──────────────────────────────────────────────────────────

const MOBILE = '9876543210';
const CANONICAL_MOBILE = '+919876543210';
const USER_ID = '60b9b0b9b0b9b0b9b0b9b0b1';

const mockUser = {
    _id: USER_ID,
    mobile: CANONICAL_MOBILE,
    name: 'John Doe',
    role: Role.USER,
    status: USER_STATUS.LIVE,
    failedLoginAttempts: 0,
    lockUntil: null,
    save: jest.fn().mockResolvedValue(true),
    toObject: function() { return this; }
};

const mockOtpRecord = {
    _id: 'otp-id-123',
    mobile: CANONICAL_MOBILE,
    otpHash: 'hashed-123456',
    attempts: 0,
    expiresAt: new Date(Date.now() + 300000),
    save: jest.fn().mockResolvedValue(true)
};

// ── Tests ────────────────────────────────────────────────────────────────────

export {
    mockUserModel,
    mockUser,
    mockOtpModel,
    AuthService,
    MOBILE,
    mockOtpRecord,
    mockBusinessModel,
    CANONICAL_MOBILE,
    mockGenerateToken,
    Role,
    env,
    OtpProvider,
    mockVerifyOtpHash,
    mockPlanModel,
    mockUserPlanModel
};
