import axios from 'axios';
import { z } from 'zod';

jest.mock('axios');
const mockAxios = axios as jest.Mocked<typeof axios>;

jest.mock('../../config/env', () => ({
    env: {
        NODE_ENV: 'test',
        JWT_SECRET: 'test-jwt-secret-min-32-chars-long-for-testing!!',
        JWT_EXPIRES_IN: '7d',
        OTP_PROVIDER: 'meta',
        META_WHATSAPP_ACCESS_TOKEN: 'fixture-only',
        META_WHATSAPP_PHONE_NUMBER_ID: '100000000000001',
        META_WHATSAPP_LANGUAGE_CODE: 'en',
        OTP_HASH_SECRET: 'local-test-hmac',
        USE_DEFAULT_OTP: false,
        DEV_STATIC_OTP: '123456',
        AUTH_BYPASS_OTP_LOCK: 'false',
    }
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
    default: {
        findOne: jest.fn(),
        create: jest.fn(),
        deleteMany: jest.fn(),
        deleteOne: jest.fn(),
    }
}));

jest.mock('../../models/Plan', () => ({
    __esModule: true,
    default: {
        findOne: jest.fn(),
    }
}));

jest.mock('../../models/UserPlan', () => ({
    __esModule: true,
    default: {
        findOneAndUpdate: jest.fn(),
    }
}));

jest.mock('../../config/redisRuntime', () => ({
    getRedisRuntimeConfig: jest.fn().mockReturnValue({
        host: 'localhost',
        port: 6379,
        db: 0,
        tlsEnabled: false,
    }),
    getRedisConnectionOptions: jest.fn().mockReturnValue({}),
}));

jest.mock('../../models/Business', () => ({
    __esModule: true,
    default: {
        findOne: jest.fn(),
    }
}));

jest.mock('../../domains/identity/application/auth/auth', () => ({
    generateToken: jest.fn().mockReturnValue('mock-jwt-whatsapp-token'),
}));

jest.mock('../../utils/distributedJobLock', () => ({ runWithDistributedJobLock: jest.fn() }));

jest.mock('../../utils/serialize', () => ({
    serializeDoc: jest.fn((doc) => doc),
}));

jest.mock('../../utils/securityMonitoring', () => ({
    recordOtpAbuseSignal: jest.fn(),
}));

import { AuthService } from '../../domains/identity/application/auth/AuthService';
import { Role, USER_STATUS } from '@esparex/contracts';

const mockUserModel = jest.requireMock<{ default: { findOne: jest.Mock } }>('../../models/User').default;
const mockOtpModel = jest.requireMock<{ default: Record<'findOne' | 'create' | 'deleteMany' | 'deleteOne', jest.Mock> }>('../../models/Otp').default;

const VALID_MOBILE = '9876543210';
const CANONICAL_MOBILE = '+919876543210';
const USER_ID = '60b9b0b9b0b9b0b9b0b9b0b1';

const mockUserRecord = {
    _id: USER_ID,
    mobile: CANONICAL_MOBILE,
    name: 'WhatsApp Tester',
    role: Role.USER,
    status: USER_STATUS.LIVE,
    failedLoginAttempts: 0,
    lockUntil: null,
    save: jest.fn().mockResolvedValue(true),
    toObject: function () { return this; }
};

export function dispatchedCode() {
    const parameter = z.object({ text: z.string().regex(/^\d{6}$/) });
    const body = z.object({ parameters: z.array(parameter) });
    const payload = z.object({ template: z.object({ components: z.array(body) }) });
    return payload.parse(mockAxios.post.mock.calls[0][1]).template.components[0].parameters[0].text;
}

export function useSession(session: object | null) {
    mockOtpModel.findOne.mockReturnValue({ sort: jest.fn().mockResolvedValue(session) });
}

export const accepted = { status: 200, data: { messages: [{ id: 'wamid.fixture', message_status: 'accepted' }] } };

beforeEach(() => {
    jest.clearAllMocks();
    mockAxios.post.mockReset();
    mockUserModel.findOne.mockResolvedValue({ ...mockUserRecord });
    mockOtpModel.deleteOne.mockResolvedValue({ deletedCount: 1 });
    useSession(null);
});

afterEach(() => {
    for (const [url] of mockAxios.post.mock.calls) {
        expect(url).toBe('https://graph.facebook.com/v25.0/100000000000001/messages');
    }
});

export { AuthService, mockUserModel, mockOtpModel, mockAxios, VALID_MOBILE, CANONICAL_MOBILE, mockUserRecord };
