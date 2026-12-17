jest.mock("@esparex/core/models/User", () => ({
    __esModule: true,
    default: {
        findOne: jest.fn(),
        find: jest.fn(),
        countDocuments: jest.fn(),
        findById: jest.fn(),
        findByIdAndUpdate: jest.fn(),
        create: jest.fn(),
    },
}));

jest.mock("@esparex/core/models/Admin", () => ({
    __esModule: true,
    default: {
        findById: jest.fn(),
        countDocuments: jest.fn(),
        find: jest.fn(),
        create: jest.fn(),
        findByIdAndUpdate: jest.fn(),
        findOne: jest.fn(),
    },
}));

jest.mock("@esparex/core/models/Ad", () => ({
    __esModule: true,
    default: {
        aggregate: jest.fn(),
    },
}));

jest.mock("@esparex/core/models/AdminMetrics", () => ({
    __esModule: true,
    default: {
        findOne: jest.fn(),
    },
}));

jest.mock("@esparex/core/utils/auth", () => ({
    hashPassword: jest.fn().mockResolvedValue("hashed-pw"),
}));

import {
    getAdminByIdForAdmin,
    normalizeAdminManagedUser,
    isLastActiveSuperAdmin,
} from "../../domains/identity";

const mockAdmin = jest.requireMock<{
    default: { findById: jest.Mock; countDocuments: jest.Mock };
}>("@esparex/core/models/Admin").default;

describe("AdminUsersService", () => {
    beforeEach(() => jest.clearAllMocks());

    it("projects admin identity and permissions without credentials or reset data", async () => {
        const select = jest.fn();
        mockAdmin.findById.mockReturnValueOnce({ select });
        await getAdminByIdForAdmin("admin-id");
        const projection = select.mock.calls[0][0];
        expect(projection).toMatchObject({ _id: 1, role: 1, permissions: 1, status: 1 });
        for (const field of ["password", "resetPasswordToken", "resetPasswordExpire", "twoFactorSecret"]) {
            expect(projection).not.toHaveProperty(field);
        }
    });

    // ─── normalizeAdminManagedUser ────────────────────────────────────────────

    describe("normalizeAdminManagedUser", () => {
        it("calls toObject() when available and normalizes status", () => {
            const doc = {
                // 'live' is the legacy user status — normalizeUserStatus maps it to canonical 'active'
                toObject: () => ({ status: "live", name: "Alice" }),
            };
            const result = normalizeAdminManagedUser(doc);
            expect(result.status).toBe("active");
            expect(result.name).toBe("Alice");
        });

        it("falls back to spread when toObject is absent", () => {
            const plain = { status: "suspended", email: "x@example.com" };
            const result = normalizeAdminManagedUser(plain);
            expect(result.status).toBe("suspended");
            expect(result.email).toBe("x@example.com");
        });

        it("returns the active fallback for unrecognised status values", () => {
            const plain = { status: "unknown_status_xyz" };
            const result = normalizeAdminManagedUser(plain);
            // normalizeUserStatus does not return null — it returns the 'active' fallback
            // for any unrecognised status string after the status vocabulary standardization
            expect(result.status).toBe("active");
        });
    });

    // ─── isLastActiveSuperAdmin ───────────────────────────────────────────────

    describe("isLastActiveSuperAdmin", () => {
        it("returns true when target IS the sole active super_admin", async () => {
            // USER_STATUS.LIVE resolves to 'live'
            mockAdmin.findById.mockReturnValue({
                select: jest.fn().mockReturnValue({
                    lean: jest.fn().mockResolvedValue({
                        role: "superAdmin",
                        status: "live",
                    }),
                }),
            });
            mockAdmin.countDocuments.mockResolvedValue(1);

            const result = await isLastActiveSuperAdmin("admin_1");
            expect(result).toBe(true);
        });

        it("returns false when there are 2+ active super_admins", async () => {
            mockAdmin.findById.mockReturnValue({
                select: jest.fn().mockReturnValue({
                    lean: jest.fn().mockResolvedValue({
                        role: "superAdmin",
                        status: "live",
                    }),
                }),
            });
            mockAdmin.countDocuments.mockResolvedValue(2);

            const result = await isLastActiveSuperAdmin("admin_1");
            expect(result).toBe(false);
        });

        it("returns false when target admin does not exist", async () => {
            mockAdmin.findById.mockReturnValue({
                select: jest.fn().mockReturnValue({
                    lean: jest.fn().mockResolvedValue(null),
                }),
            });
            mockAdmin.countDocuments.mockResolvedValue(1);

            const result = await isLastActiveSuperAdmin("ghost_admin");
            expect(result).toBe(false);
        });

        it("returns false when target is not a super_admin", async () => {
            mockAdmin.findById.mockReturnValue({
                select: jest.fn().mockReturnValue({
                    lean: jest.fn().mockResolvedValue({
                        role: "moderator",
                        status: "active",
                    }),
                }),
            });
            mockAdmin.countDocuments.mockResolvedValue(1);

            const result = await isLastActiveSuperAdmin("mod_1");
            expect(result).toBe(false);
        });

        it("returns false when target super_admin is not active (status is 'suspended' not 'live')", async () => {
            mockAdmin.findById.mockReturnValue({
                select: jest.fn().mockReturnValue({
                    lean: jest.fn().mockResolvedValue({
                        role: "superAdmin",
                        status: "suspended",  // Not 'live' → not active
                    }),
                }),
            });
            mockAdmin.countDocuments.mockResolvedValue(1);

            const result = await isLastActiveSuperAdmin("admin_suspended");
            expect(result).toBe(false);
        });
    });
});
