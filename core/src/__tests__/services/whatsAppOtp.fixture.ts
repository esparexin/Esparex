/**
 * WhatsApp OTP Flow & MSG91 Widget Integration Tests
 *
 * Requirements covered:
 * 1. Valid Indian mobile number
 * 2. WhatsApp OTP request (POST https://control.msg91.com/api/v5/widget/sendOtp)
 * 3. OTP delivery returns reqId
 * 4. Correct OTP verification (POST https://control.msg91.com/api/v5/widget/verifyOtp)
 * 5. Incorrect OTP
 * 6. Expired OTP
 * 7. Reused OTP
 * 8. Resend before 30 seconds (cooldown)
 * 9. Resend after 30 seconds (retryOtp with retryChannel 12)
 * 10. Maximum resend attempts (3)
 * 11. Provider failure handling
 * 12. Invalid mobile number
 * 13. Authentication / session creation
 * 14. Session cancellation
 * 15. Verify that NO SMS API is called anywhere in this flow
 */

import axios from 'axios';

jest.mock('axios');
const mockAxios = axios as jest.Mocked<typeof axios>;

jest.mock('../../config/env', () => ({
    env: {
        NODE_ENV: 'test',
        JWT_SECRET: 'test-jwt-secret-min-32-chars-long-for-testing!!',
        JWT_EXPIRES_IN: '7d',
        OTP_PROVIDER: 'msg91',
        MSG91_AUTH_KEY: 'test-msg91-auth-key',
        MSG91_WIDGET_ID: 'test-widget-id-3461',
        MSG91_TOKEN_AUTH: 'test-widget-client-token',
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

afterEach(() => {
    for (const [url] of mockAxios.post.mock.calls) {
        expect(url).not.toBe('https://api.msg91.com/api/v5/otp');
        expect(url).not.toBe('https://control.msg91.com/api/v5/otp');
    }
});

export { AuthService, mockUserModel, mockOtpModel, mockAxios, VALID_MOBILE, CANONICAL_MOBILE, mockUserRecord };
