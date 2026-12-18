import  {
    mockUserModel,
    mockUser,
    mockOtpModel,
    AuthService,
    MOBILE,
    CANONICAL_MOBILE,
    env,
    OtpProvider,
    mockOtpRecord
} from './AuthService.fixtures';
import { registerVerification } from './AuthService.Verification';

describe('AuthService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('sendLoginOtp', () => {
        it('should generate and send OTP for an existing active user', async () => {
            mockUserModel.findOne.mockResolvedValue(mockUser);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(null)
            });

            const result = await AuthService.sendLoginOtp(MOBILE);

            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.isNewUser).toBe(false);
                expect(result.name).toBe('John Doe');
            }
            expect(mockOtpModel.create).toHaveBeenCalledWith(expect.objectContaining({
                mobile: CANONICAL_MOBILE,
                otpHash: 'hashed-123456',
                channel: 'whatsapp'
            }));
        });

        it('should generate and hash OTP locally when provider is test', async () => {
            const originalProvider = env.OTP_PROVIDER;
            (env as any).OTP_PROVIDER = OtpProvider.TEST;
            try {
                mockUserModel.findOne.mockResolvedValue(mockUser);
                mockOtpModel.findOne.mockReturnValue({
                    sort: jest.fn().mockResolvedValue(null)
                });
                const result = await AuthService.sendLoginOtp(MOBILE);
                expect(result.success).toBe(true);
                expect(mockOtpModel.create).toHaveBeenCalledWith(expect.objectContaining({
                    mobile: CANONICAL_MOBILE,
                    otpHash: 'hashed-123456'
                }));
            } finally {
                (env as any).OTP_PROVIDER = originalProvider;
            }
        });

        it('should identify a new user', async () => {
            mockUserModel.findOne.mockResolvedValue(null);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(null)
            });

            const result = await AuthService.sendLoginOtp(MOBILE);

            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.isNewUser).toBe(true);
            }
        });

        it('should block suspended users', async () => {
            const suspendedUser = { ...mockUser, status: 'suspended' };
            mockUserModel.findOne.mockResolvedValue(suspendedUser);

            const result = await AuthService.sendLoginOtp(MOBILE);

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.code).toBe('USER_SUSPENDED');
            }
        });

        it('should block banned users', async () => {
            const bannedUser = { ...mockUser, status: 'banned' };
            mockUserModel.findOne.mockResolvedValue(bannedUser);

            const result = await AuthService.sendLoginOtp(MOBILE);

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.code).toBe('USER_BANNED');
            }
        });

        it('should block users with active temporary locks', async () => {
            const lockedUser = {
                ...mockUser,
                lockUntil: new Date(Date.now() + 1000000)
            };
            mockUserModel.findOne.mockResolvedValue(lockedUser);

            const result = await AuthService.sendLoginOtp(MOBILE);

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.code).toBe('OTP_LOCKED');
            }
        });

        it('should reject resend before 30-second cooldown expires with OTP_RESEND_COOLDOWN', async () => {
            const activeOtp = {
                ...mockOtpRecord,
                createdAt: new Date(),
                lastSentAt: new Date(Date.now() - 10000), // 10s ago, cooldown is 30s
                expiresAt: new Date(Date.now() + 890000),
                resendAttempts: 0,
                save: jest.fn().mockResolvedValue(true)
            };
            mockUserModel.findOne.mockResolvedValue(mockUser);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(activeOtp)
            });

            const result = await AuthService.sendLoginOtp(MOBILE);

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.status).toBe(429);
                expect(result.code).toBe('OTP_RESEND_COOLDOWN');
                expect(result.error).toContain('Please wait');
            }
        });

        it('should allow resend after 30-second cooldown and increment resendAttempts', async () => {
            const activeOtp = {
                ...mockOtpRecord,
                createdAt: new Date(Date.now() - 40000),
                lastSentAt: new Date(Date.now() - 35000), // 35s ago, cooldown is 30s
                expiresAt: new Date(Date.now() + 865000),
                resendAttempts: 1,
                save: jest.fn().mockResolvedValue(true)
            };
            mockUserModel.findOne.mockResolvedValue(mockUser);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(activeOtp)
            });

            const result = await AuthService.sendLoginOtp(MOBILE);

            expect(result.success).toBe(true);
            expect(activeOtp.resendAttempts).toBe(2);
            expect(activeOtp.save).toHaveBeenCalled();
        });

        it('should block resend when maximum resend attempts (3) reached with OTP_RESEND_LIMIT_REACHED', async () => {
            const activeOtp = {
                ...mockOtpRecord,
                createdAt: new Date(Date.now() - 120000),
                lastSentAt: new Date(Date.now() - 40000), // Cooldown passed
                expiresAt: new Date(Date.now() + 780000),
                resendAttempts: 3, // Max resends reached
                save: jest.fn().mockResolvedValue(true)
            };
            mockUserModel.findOne.mockResolvedValue(mockUser);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(activeOtp)
            });

            const result = await AuthService.sendLoginOtp(MOBILE);

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.status).toBe(429);
                expect(result.code).toBe('OTP_RESEND_LIMIT_REACHED');
            }
        });
    });

    registerVerification();

});
