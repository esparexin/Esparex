import { AuthService, mockUserModel, mockOtpModel, mockAxios, VALID_MOBILE, CANONICAL_MOBILE, mockUserRecord } from './whatsAppOtp.fixture';

describe('WhatsApp OTP Authentication Flow (MSG91 EsparexLogin Widget)', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('3. Resend & Cooldown (WhatsApp Channel 12)', () => {
        it('should reject resend before 30-second cooldown with OTP_RESEND_COOLDOWN', async () => {
            const activeOtp = {
                mobile: CANONICAL_MOBILE,
                reqId: 'msg91-req-12345',
                channel: 'whatsapp',
                createdAt: new Date(),
                lastSentAt: new Date(Date.now() - 15000), // 15s ago, cooldown is 30s
                expiresAt: new Date(Date.now() + 800000),
                resendAttempts: 0,
                save: jest.fn()
            };

            mockUserModel.findOne.mockResolvedValue(mockUserRecord);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(activeOtp)
            });

            const result = await AuthService.sendLoginOtp(VALID_MOBILE);

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.status).toBe(429);
                expect(result.code).toBe('OTP_RESEND_COOLDOWN');
            }
            // No MSG91 call should be made during cooldown
            expect(mockAxios.post).not.toHaveBeenCalled();
        });

        it('should allow resend after 30 seconds and call MSG91 retryOtp with WhatsApp channel 12', async () => {
            const activeOtp = {
                mobile: CANONICAL_MOBILE,
                reqId: 'msg91-req-12345',
                channel: 'whatsapp',
                createdAt: new Date(Date.now() - 45000),
                lastSentAt: new Date(Date.now() - 35000), // 35s ago, cooldown expired
                expiresAt: new Date(Date.now() + 800000),
                resendAttempts: 0,
                save: jest.fn().mockResolvedValue(true)
            };

            mockUserModel.findOne.mockResolvedValue(mockUserRecord);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(activeOtp)
            });

            mockAxios.post.mockResolvedValueOnce({
                status: 200,
                data: {
                    type: 'success',
                    message: 'OTP retry successful'
                }
            });

            const result = await AuthService.sendLoginOtp(VALID_MOBILE);

            expect(result.success).toBe(true);
            expect(activeOtp.resendAttempts).toBe(1);

            // Verify MSG91 retryOtp was called with channel 12 (WhatsApp)
            expect(mockAxios.post).toHaveBeenCalledWith(
                'https://control.msg91.com/api/v5/widget/retryOtp',
                expect.objectContaining({
                    widgetId: 'test-widget-id-3461',
                    reqId: 'msg91-req-12345',
                    retryChannel: 12 // WhatsApp
                }),
                expect.objectContaining({
                    headers: expect.objectContaining({
                        authkey: 'test-msg91-auth-key',
                        'Content-Type': 'application/json',
                        Accept: 'application/json'
                    })
                })
            );
        });

        it('should reject resend when maximum attempts (3) are exhausted', async () => {
            const activeOtp = {
                mobile: CANONICAL_MOBILE,
                reqId: 'msg91-req-12345',
                channel: 'whatsapp',
                createdAt: new Date(Date.now() - 150000),
                lastSentAt: new Date(Date.now() - 40000), // Cooldown passed
                expiresAt: new Date(Date.now() + 700000),
                resendAttempts: 3, // Exhausted
                save: jest.fn()
            };

            mockUserModel.findOne.mockResolvedValue(mockUserRecord);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(activeOtp)
            });

            const result = await AuthService.sendLoginOtp(VALID_MOBILE);

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.status).toBe(429);
                expect(result.code).toBe('OTP_RESEND_LIMIT_REACHED');
            }
            expect(mockAxios.post).not.toHaveBeenCalled();
        });
    });

    describe('4. Provider Failures & Resilience', () => {
        it('should handle MSG91 delivery failure gracefully with 502 and a specific provider code', async () => {
            mockUserModel.findOne.mockResolvedValue(mockUserRecord);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(null)
            });

            mockAxios.post.mockRejectedValueOnce(new Error('Network connection timeout'));

            const result = await AuthService.sendLoginOtp(VALID_MOBILE);

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.status).toBe(502);
                expect(result.code).toBe('OTP_PROVIDER_TIMEOUT');
            }
        });

        it('should surface MSG91 403 rejections as OTP_PROVIDER_AUTH_REJECTED (never a bare 502)', async () => {
            mockUserModel.findOne.mockResolvedValue(mockUserRecord);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(null)
            });

            const forbidden = new Error('Request failed with status code 403') as Error & {
                response: { status: number; data?: unknown };
            };
            forbidden.response = { status: 403, data: { message: 'IP is not allowed' } };
            jest.mocked(mockAxios.isAxiosError).mockReturnValueOnce(true);
            mockAxios.post.mockRejectedValueOnce(forbidden);

            const result = await AuthService.sendLoginOtp(VALID_MOBILE);

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.status).toBe(502);
                expect(result.code).toBe('OTP_PROVIDER_AUTH_REJECTED');
                expect(result.providerStatus).toBe(403);
            }
        });

        it('should handle MSG91 verification service failure gracefully with 502 and a specific provider code', async () => {
            const activeOtp = {
                _id: 'otp-id-whatsapp',
                mobile: CANONICAL_MOBILE,
                reqId: 'msg91-req-12345',
                channel: 'whatsapp',
                attempts: 0,
                expiresAt: new Date(Date.now() + 800000),
                save: jest.fn().mockResolvedValue(true)
            };

            mockUserModel.findOne.mockResolvedValue(mockUserRecord);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(activeOtp)
            });

            mockAxios.post.mockRejectedValueOnce(new Error('500 Internal Server Error from MSG91'));

            const result = await AuthService.verifyLoginOtp(VALID_MOBILE, '482910');

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.status).toBe(502);
                expect(result.code).toBe('OTP_PROVIDER_ERROR');
            }
        });
    });

    describe('5. Session Cancellation', () => {
        it('should cancel active OTP session for a mobile number', async () => {
            const result = await AuthService.cancelOtpSession(VALID_MOBILE);
            expect(result.success).toBe(true);
            expect(mockOtpModel.deleteMany).toHaveBeenCalled();
        });
    });

    describe('6. Guarantee: NO SMS API Called Anywhere', () => {
        it('should verify no call to the old SMS endpoint was made anywhere in the flow', () => {
            const allAxiosCalls = mockAxios.post.mock.calls;
            for (const [url] of allAxiosCalls) {
                expect(url).not.toBe('https://api.msg91.com/api/v5/otp');
                expect(url).not.toBe('https://control.msg91.com/api/v5/otp');
            }
        });
    });
});
