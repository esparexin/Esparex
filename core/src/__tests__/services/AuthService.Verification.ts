import  {
    mockSession, mockBootstrap,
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
} from './AuthService.fixtures';
export function registerVerification() {
    describe('verifyLoginOtp', () => {
        it('should reject verification when OTP record not found or already used with OTP_ALREADY_USED', async () => {
            mockUserModel.findOne.mockResolvedValue(mockUser);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(null)
            });

            const result = await AuthService.verifyLoginOtp(MOBILE, '999999');

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.status).toBe(400);
                expect(result.code).toBe('OTP_ALREADY_USED');
            }
        });

        it('should verify correct OTP and return token for existing user', async () => {
            mockUserModel.findOne.mockResolvedValue(mockUser);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(mockOtpRecord)
            });
            mockBusinessModel.findOne.mockResolvedValue(null);

            const result = await AuthService.verifyLoginOtp(MOBILE, '123456');

            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.token).toBe('mock-jwt-token');
                expect(result.user.mobile).toBe(CANONICAL_MOBILE);
            }
            expect(mockGenerateToken).toHaveBeenCalledWith(expect.objectContaining({
                role: Role.USER
            }));
        });

        it('should accept static OTP bypass before validating a fresh stored OTP record', async () => {
            const generatedOtpRecord = {
                ...mockOtpRecord,
                otpHash: 'hashed-generated-otp'
            };
            mockUserModel.findOne.mockResolvedValue(mockUser);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(generatedOtpRecord)
            });
            mockBusinessModel.findOne.mockResolvedValue(null);

            const prevProvider = env.OTP_PROVIDER;
            const prevUseDefault = env.USE_DEFAULT_OTP;
            env.OTP_PROVIDER = OtpProvider.TEST;
            env.USE_DEFAULT_OTP = true;
            try {
                const result = await AuthService.verifyLoginOtp(MOBILE, '123456');

                expect(result.success).toBe(true);
                expect(mockVerifyOtpHash).not.toHaveBeenCalled();
                expect(generatedOtpRecord.save).not.toHaveBeenCalled();
                expect(mockOtpModel.deleteMany).toHaveBeenCalled();
                expect(mockBootstrap).not.toHaveBeenCalled();
                if (result.success) {
                    expect(result.token).toBe('mock-jwt-token');
                    expect(result.user.mobile).toBe(CANONICAL_MOBILE);
                }
            } finally {
                env.OTP_PROVIDER = prevProvider;
                env.USE_DEFAULT_OTP = prevUseDefault;
            }
        });

        it('rolls back registration when the wallet write fails', async () => {
            mockUserModel.findOne.mockResolvedValue(null);
            mockOtpModel.findOne.mockReturnValue({ sort: jest.fn().mockResolvedValue(mockOtpRecord) });
            mockUserModel.create.mockResolvedValue([mockUser]);
            mockPlanModel.findOne.mockResolvedValue({ _id: 'plan-free-id', limits: { maxAds: 6, smartAlerts: 3 } });
            mockBootstrap.mockRejectedValueOnce(new Error('usage initialization failed'));
            await expect(AuthService.verifyLoginOtp(MOBILE, '123456', 'New User')).rejects.toThrow();
            expect(mockSession.abortTransaction).toHaveBeenCalledTimes(1);
            expect(mockSession.commitTransaction).not.toHaveBeenCalled();
            expect(mockGenerateToken).not.toHaveBeenCalled();
        });

        it('should create new user and assign default plan if user does not exist', async () => {
            mockUserModel.findOne.mockResolvedValue(null);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(mockOtpRecord)
            });

            const newUser = { ...mockUser, _id: 'new-user-id', name: 'New User' };
            mockUserModel.create.mockResolvedValue([newUser]);
            mockPlanModel.findOne.mockResolvedValue({ _id: 'plan-free-id', limits: { maxAds: 6, smartAlerts: 3 }, isDefault: true, userType: 'both' });

            const result = await AuthService.verifyLoginOtp(MOBILE, '123456', 'New User');

            expect(result.success).toBe(true);
            expect(mockUserModel.create).toHaveBeenCalledWith([expect.objectContaining({
                name: 'New User', isVerified: true, isPhoneVerified: true,
                mobile: CANONICAL_MOBILE
            })], { session: mockSession });
            expect(mockBootstrap).toHaveBeenCalledWith(
                [expect.objectContaining({ userId: newUser._id, type: 'AD_POSTING', quantity: 6 }),
                    expect.objectContaining({ userId: newUser._id, type: 'SMART_ALERT_SLOT', quantity: 3 })],
                expect.objectContaining({ session: mockSession })
            );
            expect(mockSession.commitTransaction).toHaveBeenCalledTimes(1);
            // Verify the free plan query scopes to non-business userTypes
            // to prevent BUSINESS_BASE (also isDefault:true) from being assigned to normal users.
            expect(mockPlanModel.findOne).toHaveBeenCalledWith(
                expect.objectContaining({
                    isDefault: true,
                    active: true,
                    isSystemPlan: true
                })
            );
            expect(mockUserPlanModel.findOneAndUpdate).toHaveBeenCalledWith(
                expect.objectContaining({ userId: 'new-user-id', planId: 'plan-free-id' }),
                expect.any(Object),
                expect.any(Object)
            );
        });

        it('should throw error for new user registration if name is missing', async () => {
            mockUserModel.findOne.mockResolvedValue(null);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(mockOtpRecord)
            });

            const result = await AuthService.verifyLoginOtp(MOBILE, '123456'); // No name provided

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.code).toBe('NAME_REQUIRED');
            }
        });

        it('should handle invalid OTP and decrement attempts', async () => {
            mockUserModel.findOne.mockResolvedValue(mockUser);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(mockOtpRecord)
            });

            const result = await AuthService.verifyLoginOtp(MOBILE, 'wrong-otp');

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.code).toBe('OTP_INVALID');
                expect(result.attemptsLeft).toBe(4); // 5 - 1
            }
            expect(mockOtpRecord.save).toHaveBeenCalled();
        });

        it('should handle expired OTP', async () => {
            const expiredOtp = {
                ...mockOtpRecord,
                expiresAt: new Date(Date.now() - 1000)
            };
            mockUserModel.findOne.mockResolvedValue(mockUser);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(expiredOtp)
            });

            const result = await AuthService.verifyLoginOtp(MOBILE, 'wrong-static-otp');

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.code).toBe('OTP_EXPIRED');
            }
            expect(mockOtpModel.deleteOne).toHaveBeenCalledWith({ _id: expiredOtp._id, expiresAt: { $lte: expect.any(Date) } });
        });

        it('should lock account after too many failed attempts', async () => {
            const nearLimitOtp = {
                ...mockOtpRecord,
                attempts: 4
            };
            mockUserModel.findOne.mockResolvedValue(mockUser);
            mockOtpModel.findOne.mockReturnValue({
                sort: jest.fn().mockResolvedValue(nearLimitOtp)
            });

            const result = await AuthService.verifyLoginOtp(MOBILE, 'wrong-otp');

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.code).toBe('OTP_LOCKED');
                expect(result.lockUntil).toBeDefined();
            }
            expect(mockOtpModel.deleteMany).toHaveBeenCalled();
        });
    });
}
