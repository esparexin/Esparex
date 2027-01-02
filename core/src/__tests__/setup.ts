import { isolateTestDatabases } from '../../../tests/databaseEnvironment';

isolateTestDatabases(process.env);
// Never inherit a real delivery provider from developer credentials.
process.env.OTP_PROVIDER = 'test';

// Fallbacks for core/src/config/env.ts validation in test environment
process.env.JWT_SECRET = 'test_secret_key_at_least_32_characters_long';
process.env.HMAC_SECRET = 'test_hmac_secret_at_least_32_characters_long';
process.env.RAZORPAY_KEY_ID = 'rzp_test_id';
process.env.RAZORPAY_KEY_SECRET = 'rzp_test_secret';
process.env.RAZORPAY_WEBHOOK_SECRET = 'test_webhook_secret';

jest.mock('@sentry/profiling-node', () => ({
    nodeProfilingIntegration: jest.fn(() => ({})),
}));
