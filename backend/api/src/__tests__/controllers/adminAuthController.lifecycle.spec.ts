import  {
    crypto,
    mockAdmin,
    createMockRes,
    resetPassword,
    mockRevokeAdminSessionsForAdmin
} from './adminAuthController.lifecycle.fixtures';
import { registerLoginSuccess } from './adminAuthController.lifecycle.LoginSuccess';
import { registerLoginRejections } from './adminAuthController.lifecycle.LoginRejections';
import { registerPasswordRecovery } from './adminAuthController.lifecycle.PasswordRecovery';

describe(
    "admin auth lifecycle regressions",
    () => {

        beforeEach(() => {
            jest.clearAllMocks();
        });

        registerLoginSuccess();

        registerLoginRejections();

        it(
            "resets password without pre-hashing in controller (model hook handles hashing)",
            async () => {
                const save = jest
                    .fn()
                    .mockResolvedValue(
                        undefined
                    );

                const adminDoc = {
                    _id:
                        "507f1f77bcf86cd799439011",

                    resetPasswordToken:
                        crypto
                            .createHash(
                                "sha256"
                            )
                            .update(
                                "raw-reset-token"
                            )
                            .digest(
                                "hex"
                            ),

                    resetPasswordExpire:
                        new Date(
                            Date.now() +
                            60_000
                        ),

                    password:
                        "old-password",

                    save,
                };

                mockAdmin.findOne.mockResolvedValue(
                    adminDoc
                );

                const req = {
                    params: {
                        token: "raw-reset-token",
                    },

                    body: {
                        password:
                            "NewSecurePassword123!",
                    },
                } as any;

                const res =
                    createMockRes(req);

                await resetPassword(
                    req,
                    res
                );

                expect(
                    adminDoc.password
                ).toBe(
                    "NewSecurePassword123!"
                );

                expect(
                    save
                ).toHaveBeenCalled();

                expect(
                    res.status
                ).toHaveBeenCalledWith(
                    200
                );

                expect(
                    res.json
                ).toHaveBeenCalledWith(
                    expect.objectContaining(
                        {
                            success: true,
                        }
                    )
                );

                expect(
                    mockRevokeAdminSessionsForAdmin
                ).toHaveBeenCalledWith(
                    "507f1f77bcf86cd799439011"
                );
            }
        );

        registerPasswordRecovery();

    }
);
