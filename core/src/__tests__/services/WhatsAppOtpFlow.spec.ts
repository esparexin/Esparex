import { AuthService, mockUserModel, mockOtpModel, mockAxios, VALID_MOBILE, CANONICAL_MOBILE, mockUserRecord } from './whatsAppOtp.fixture';

describe('WhatsApp OTP Authentication Flow (MSG91 EsparexLogin Widget)', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('1. WhatsApp OTP Request & Delivery via MSG91 Widget', () => {
        it('should dispatch OTP via WhatsApp using MSG91 widget sendOtp endpoint', async () => {
            mockUserModel.findOne.mockResolvedValue(mockUserRecord);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(null)
            });

            mockAxios.post.mockResolvedValueOnce({
                status: 200,
                data: {
                    type: 'success',
                    message: 'OTP sent successfully',
                    reqId: 'msg91-req-12345'
                }
            });

            const result = await AuthService.sendLoginOtp(VALID_MOBILE);

            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.otpExpiresIn).toBe(900); // 15 minutes
                expect(result.name).toBe('WhatsApp Tester');
            }

            // Verify the exact MSG91 OTP Widget sendOtp endpoint was called
            expect(mockAxios.post).toHaveBeenCalledWith(
                'https://control.msg91.com/api/v5/widget/sendOtp',
                expect.objectContaining({
                    widgetId: 'test-widget-id-3461',
                    identifier: '919876543210'
                }),
                expect.objectContaining({
                    headers: expect.objectContaining({
                        authkey: 'test-msg91-auth-key',
                        'Content-Type': 'application/json',
                        Accept: 'application/json'
                    })
                })
            );

            // Verify payload adheres strictly to account-level authkey strategy without tokenAuth collision
            expect(mockAxios.post.mock.calls[0][1]).not.toHaveProperty('tokenAuth');

            // Verify Otp model stores reqId and channel: whatsapp
            expect(mockOtpModel.create).toHaveBeenCalledWith(expect.objectContaining({
                mobile: CANONICAL_MOBILE,
                reqId: 'msg91-req-12345',
                channel: 'whatsapp',
                attempts: 0,
                resendAttempts: 0
            }));
        });
    });

    describe('2. WhatsApp OTP Verification via MSG91 Widget', () => {
        it('should verify correct OTP server-side with MSG91 widget and return token', async () => {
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

            mockAxios.post.mockResolvedValueOnce({
                status: 200,
                data: {
                    type: 'success',
                    message: 'OTP verified successfully'
                }
            });

            const result = await AuthService.verifyLoginOtp(VALID_MOBILE, '482910');

            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.token).toBe('mock-jwt-whatsapp-token');
            }

            // Verify server-side MSG91 verifyOtp call
            expect(mockAxios.post).toHaveBeenCalledWith(
                'https://control.msg91.com/api/v5/widget/verifyOtp',
                expect.objectContaining({
                    widgetId: 'test-widget-id-3461',
                    reqId: 'msg91-req-12345',
                    otp: '482910'
                }),
                expect.objectContaining({
                    headers: expect.objectContaining({
                        authkey: 'test-msg91-auth-key',
                        'Content-Type': 'application/json',
                        Accept: 'application/json'
                    })
                })
            );

            // Verify record deleted to prevent replay attacks
            expect(mockOtpModel.deleteMany).toHaveBeenCalled();
        });

        it('should handle incorrect OTP from MSG91 and decrement remaining attempts', async () => {
            const activeOtp = {
                _id: 'otp-id-whatsapp',
                mobile: CANONICAL_MOBILE,
                reqId: 'msg91-req-12345',
                channel: 'whatsapp',
                attempts: 1,
                expiresAt: new Date(Date.now() + 800000),
                save: jest.fn().mockResolvedValue(true)
            };

            mockUserModel.findOne.mockResolvedValue(mockUserRecord);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(activeOtp)
            });

            mockAxios.post.mockResolvedValueOnce({
                status: 200,
                data: {
                    type: 'error',
                    message: 'OTP not match'
                }
            });

            const result = await AuthService.verifyLoginOtp(VALID_MOBILE, '000000');

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.code).toBe('OTP_INVALID');
                expect(result.attemptsLeft).toBe(3); // 5 - (1 + 1)
            }
            expect(activeOtp.attempts).toBe(2);
            expect(activeOtp.save).toHaveBeenCalled();
        });

        it('should reject already used OTP with OTP_ALREADY_USED', async () => {
            mockUserModel.findOne.mockResolvedValue(mockUserRecord);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(null)
            });

            const result = await AuthService.verifyLoginOtp(VALID_MOBILE, '482910');

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.code).toBe('OTP_ALREADY_USED');
                expect(result.status).toBe(400);
            }
        });

        it('should reject expired OTP with OTP_EXPIRED', async () => {
            const expiredOtp = {
                _id: 'otp-expired-id',
                mobile: CANONICAL_MOBILE,
                reqId: 'msg91-req-expired',
                channel: 'whatsapp',
                attempts: 0,
                expiresAt: new Date(Date.now() - 5000), // Expired 5 seconds ago
                save: jest.fn().mockResolvedValue(true)
            };

            mockUserModel.findOne.mockResolvedValue(mockUserRecord);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(expiredOtp)
            });

            const result = await AuthService.verifyLoginOtp(VALID_MOBILE, '482910');

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.code).toBe('OTP_EXPIRED');
            }
            expect(mockOtpModel.deleteOne).toHaveBeenCalledWith({ _id: 'otp-expired-id' });
        });
    });
});
