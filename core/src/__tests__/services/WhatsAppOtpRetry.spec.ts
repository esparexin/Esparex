import { AuthService, mockOtpModel, mockAxios, VALID_MOBILE, CANONICAL_MOBILE, accepted, useSession, dispatchedCode } from './whatsAppOtp.fixture';
import { hashOtp } from '../../utils/otpSecurity';

function activeSession() {
    const session = {
        otpHash: hashOtp('000000'), attempts: 2, resendAttempts: 1,
        lastSentAt: new Date(Date.now() - 31000), expiresAt: new Date(Date.now() + 60000), save: jest.fn(),
    };
    useSession(session);
    return session;
}

describe('WhatsApp resend and provider failures', () => {
    it('replaces the previous code only after acceptance and preserves failed attempts', async () => {
        const session = activeSession();
        mockAxios.post.mockResolvedValueOnce(accepted);
        await expect(AuthService.sendLoginOtp(CANONICAL_MOBILE)).resolves.toMatchObject({ success: true, otpExpiresIn: 300 });
        expect(session.otpHash).toBe(hashOtp(dispatchedCode()));
        expect(session.expiresAt.getTime() - session.lastSentAt.getTime()).toBe(300000);
        expect(session.resendAttempts).toBe(2);
        expect(session.attempts).toBe(2);
        expect(session.save).toHaveBeenCalledTimes(1);
        await expect(AuthService.verifyLoginOtp(VALID_MOBILE, '000000')).resolves.toMatchObject({ code: 'OTP_INVALID' });
    });

    it('enforces the cooldown and resend cap before dispatch', async () => {
        const session = activeSession();
        session.lastSentAt = new Date();
        await expect(AuthService.sendLoginOtp(VALID_MOBILE)).resolves.toMatchObject({ code: 'OTP_RESEND_COOLDOWN' });
        session.lastSentAt = new Date(Date.now() - 31000);
        session.resendAttempts = 3;
        await expect(AuthService.sendLoginOtp(VALID_MOBILE)).resolves.toMatchObject({ code: 'OTP_RESEND_LIMIT_REACHED' });
        expect(mockAxios.post).not.toHaveBeenCalled();
    });

    it.each([{}, { messages: [] }, { messages: [{ id: 'id', message_status: 'held_for_quality_assessment' }] },
        { error: { code: 100 }, messages: [{ id: 'id' }] }])('keeps the previous code on unconfirmed response %o', async data => {
        const session = activeSession();
        mockAxios.post.mockResolvedValueOnce({ status: 200, data });
        await expect(AuthService.sendLoginOtp(VALID_MOBILE)).resolves.toMatchObject({ status: 502, code: 'OTP_PROVIDER_ERROR' });
        expect(session.otpHash).toBe(hashOtp('000000'));
        expect(session.save).not.toHaveBeenCalled();
        expect(mockOtpModel.deleteMany).not.toHaveBeenCalled();
    });

    it.each([
        [403, 'ERR_BAD_REQUEST', 'OTP_PROVIDER_AUTH_REJECTED'],
        [401, 'ERR_BAD_REQUEST', 'OTP_PROVIDER_AUTH_REJECTED'],
        [undefined, 'ETIMEDOUT', 'OTP_PROVIDER_TIMEOUT'],
        [500, 'ERR_BAD_RESPONSE', 'OTP_PROVIDER_ERROR'],
    ] as const)('handles status %s and %s without exposing secrets', async (status, code, expected) => {
        mockAxios.isAxiosError.mockReturnValueOnce(true);
        mockAxios.post.mockRejectedValueOnce({ code, response: { status }, message: 'sensitive-detail' });
        const result = await AuthService.sendLoginOtp(VALID_MOBILE);
        expect(result).toMatchObject({ status: 502, code: expected });
        expect(JSON.stringify(result)).not.toContain('sensitive-detail');
        expect(mockOtpModel.create).not.toHaveBeenCalled();
    });

    it('invalidates a cancelled session without sending', async () => {
        await AuthService.cancelOtpSession(VALID_MOBILE);
        expect(mockOtpModel.deleteMany).toHaveBeenCalledWith({ mobile: { $in: expect.arrayContaining([CANONICAL_MOBILE]) } });
        expect(mockAxios.post).not.toHaveBeenCalled();
    });
});
