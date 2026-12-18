import { AuthService, mockOtpModel, mockAxios, VALID_MOBILE, CANONICAL_MOBILE, accepted, useSession, dispatchedCode } from './whatsAppOtp.fixture';
import { hashOtp, verifyOtpHash } from '../../utils/otpSecurity';
import { env } from '../../config/env';
import { runWithDistributedJobLock } from '../../utils/distributedJobLock';

describe('Direct WhatsApp login', () => {
    it('maps a six-digit code to the body and copy button and verifies locally exactly once', async () => {
        mockAxios.post.mockResolvedValueOnce(accepted);
        const result = await AuthService.sendLoginOtp(VALID_MOBILE);
        expect(result).toMatchObject({ success: true, otpExpiresIn: 300, isNewUser: false });
        const [, payload, config] = mockAxios.post.mock.calls[0];
        const code = dispatchedCode();
        expect(code).toMatch(/^\d{6}$/);
        const parameters = [{ type: 'text', text: code }];
        expect(payload).toEqual({
            messaging_product: 'whatsapp', to: '919876543210', type: 'template',
            template: {
                name: 'esparex_auth_otp', language: { code: 'en' },
                components: [
                    { type: 'body', parameters },
                    { type: 'button', sub_type: 'url', index: '0', parameters },
                ],
            },
        });
        expect(config).toMatchObject({ headers: { Authorization: 'Bearer fixture-only' }, maxRedirects: 0 });
        const record = mockOtpModel.create.mock.calls[0][0];
        expect(record).toMatchObject({ mobile: CANONICAL_MOBILE, channel: 'whatsapp', attempts: 0, resendAttempts: 0 });
        expect(record.expiresAt.getTime() - record.lastSentAt.getTime()).toBe(300000);
        expect(verifyOtpHash(code, record.otpHash)).toBe(true);
        expect(record).not.toHaveProperty('otp');
        expect(result).not.toHaveProperty('otpHash');
        useSession({ ...record, _id: 'session' });
        mockOtpModel.deleteOne.mockResolvedValueOnce({ deletedCount: 1 }).mockResolvedValueOnce({ deletedCount: 0 });
        await expect(AuthService.verifyLoginOtp(VALID_MOBILE, code)).resolves.toMatchObject({
            success: true, token: 'mock-jwt-whatsapp-token',
        });
        expect(mockOtpModel.deleteOne).toHaveBeenCalledWith({
            _id: 'session', otpHash: record.otpHash, expiresAt: { $gt: expect.any(Date) },
        });
        await expect(AuthService.verifyLoginOtp(VALID_MOBILE, code)).resolves.toMatchObject({ code: 'OTP_ALREADY_USED' });
        expect(mockAxios.post).toHaveBeenCalledTimes(1);
    });

    it('rejects incorrect, expired and provider-managed codes without network verification', async () => {
        const session = { otpHash: hashOtp('384576'), attempts: 0, save: jest.fn(), expiresAt: new Date(Date.now() + 5000) };
        useSession(session);
        await expect(AuthService.verifyLoginOtp(VALID_MOBILE, '123456')).resolves.toMatchObject({ code: 'OTP_INVALID', attemptsLeft: 4 });
        expect(session.save).toHaveBeenCalled();
        useSession({ ...session, expiresAt: new Date() });
        await expect(AuthService.verifyLoginOtp(VALID_MOBILE, '384576')).resolves.toMatchObject({ code: 'OTP_EXPIRED' });
        useSession({ reqId: 'widget-session' });
        await expect(AuthService.verifyLoginOtp(VALID_MOBILE, '384576')).resolves.toMatchObject({ code: 'OTP_ALREADY_USED' });
        expect(mockAxios.post).not.toHaveBeenCalled();
    });

    it('addresses the full international number under the production lock using mocked transport', async () => {
        const previous = env.NODE_ENV;
        try {
            env.NODE_ENV = 'production';
            jest.mocked(runWithDistributedJobLock).mockImplementationOnce((_job, _options, run) => run());
            mockAxios.post.mockResolvedValueOnce(accepted);
            await expect(AuthService.sendLoginOtp('9187654321')).resolves.toMatchObject({ success: true });
            expect(mockAxios.post.mock.calls[0][1]).toMatchObject({ to: '919187654321' });
        } finally {
            env.NODE_ENV = previous;
        }
    });

    it('blocks concurrent production requests when the distributed lock cannot be acquired', async () => {
        const previous = env.NODE_ENV;
        try {
            env.NODE_ENV = 'production';
            await expect(AuthService.sendLoginOtp(VALID_MOBILE)).resolves.toMatchObject({ status: 429 });
            expect(runWithDistributedJobLock).toHaveBeenCalledWith('login_otp',
                expect.objectContaining({ failOpen: false, lockKey: expect.not.stringContaining(VALID_MOBILE) }), expect.any(Function));
            expect(mockAxios.post).not.toHaveBeenCalled();
        } finally {
            env.NODE_ENV = previous;
        }
    });
});
