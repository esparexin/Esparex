import  {
    USER_STATUS,
    mockAdmin,
    createMockRes,
    adminLogin
} from './adminAuthController.lifecycle.fixtures';
export function registerLoginSuccess() {
    it(
        "logs in successfully for LIVE admin (POST /api/v1/admin/login flow)",
        async () => {
            const activeAdmin = {
                _id: {
                    toString: () =>
                        "507f1f77bcf86cd799439011",
                },

                firstName: "Ops",

                lastName: "Lead",

                email: "ops@example.com",

                password:
                    "hashed-password",

                role: "super_admin",

                status:
                    USER_STATUS.LIVE,

                permissions: [
                    "system:config",
                ],

                twoFactorEnabled:
                    false,

                comparePassword:
                    jest
                        .fn()
                        .mockResolvedValue(
                            true
                        ),

                toObject: jest.fn(
                    () => ({
                        _id: {
                            toString:
                                () =>
                                    "507f1f77bcf86cd799439011",
                        },

                        firstName:
                            "Ops",

                        lastName:
                            "Lead",

                        email:
                            "ops@example.com",

                        role: "super_admin",

                        status:
                            USER_STATUS.LIVE,

                        permissions:
                            [
                                "system:config",
                            ],
                    })
                ),
            };

            mockAdmin.findOne.mockReturnValue(
                {
                    select: jest
                        .fn()
                        .mockResolvedValue(
                            activeAdmin
                        ),
                }
            );

            const req = {
                body: {
                    email:
                        "ops@example.com",

                    password:
                        "Admin@12345",
                },

                headers: {
                    "user-agent":
                        "jest-agent",
                },

                socket: {
                    remoteAddress:
                        "127.0.0.1",
                },

                originalUrl:
                    "/api/v1/admin/login",
            } as any;

            const res =
                createMockRes(req);

            await adminLogin(
                req,
                res
            );

            expect(
                mockAdmin.findOne
            ).toHaveBeenCalledWith(
                {
                    email:
                        "ops@example.com",
                }
            );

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

                        data:
                            expect.objectContaining(
                                {
                                    accessToken:
                                        "jwt_admin_token",
                                }
                            ),
                    }
                )
            );
        }
    );

}
