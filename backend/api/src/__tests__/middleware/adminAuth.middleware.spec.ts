jest.mock("@esparex/core/utils/auth", () => ({
    __esModule: true,
    verifyAdminToken: jest.fn(),
}));

jest.mock("@esparex/core/domains/identity", () => ({
    __esModule: true,
    validateAdminSession: jest.fn(),
    getAdminSessionTtlMs: jest.fn(() => 8 * 60 * 60 * 1000),
    getAdminByIdForAdmin: jest.fn(),
}));

jest.mock("@esparex/core/utils/cookieHelper", () => ({
    __esModule: true,
    getAdminCookieOptions: jest.fn(() => ({ path: "/api/v1/admin" })),
    getAuthCookieOptions: jest.fn(() => ({ path: "/" })),
}));

import { NOTIFICATIONS_MANAGE } from "@esparex/shared";
import { request, Request, Response } from "express";
import { verifyAdminToken } from "@esparex/core";
import { validateAdminSession, getAdminByIdForAdmin } from "@esparex/core/domains/identity";
import { requireAdmin, requirePermission } from "../../middleware/adminAuth";

const createMockRes = () => {
    const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis(),
        cookie: jest.fn(),
        clearCookie: jest.fn(),
    } as any;
    return res;
};

describe("adminAuth middleware", () => {
    const mockGetAdminById = getAdminByIdForAdmin as jest.Mock;
    const mockVerifyAdminToken = verifyAdminToken as jest.Mock;
    const mockValidateAdminSession = validateAdminSession as jest.Mock;

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("returns 401 when token is missing", async () => {
        const req = { cookies: {}, originalUrl: "/api/v1/admin/users" } as any;
        const res = createMockRes();
        const next = jest.fn();

        await requireAdmin(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(next).not.toHaveBeenCalled();
    });

    it("returns 401 when session is revoked/missing", async () => {
        const req = { cookies: { admin_token: "jwt_token" }, originalUrl: "/api/v1/admin/users" } as any;
        const res = createMockRes();
        const next = jest.fn();

        mockVerifyAdminToken.mockReturnValue({ id: "admin_1", role: "admin", jti: "jti_1" });
        mockValidateAdminSession.mockResolvedValue(null);

        await requireAdmin(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                success: false,
                error: 'Unauthorized: Session expired. Please login again.',
            })
        );
        expect(next).not.toHaveBeenCalled();
    });

    it("passes when token, session, and admin are valid", async () => {
        const req = { cookies: { admin_token: "jwt_token" }, originalUrl: "/api/v1/admin/users" } as any;
        const res = createMockRes();
        const next = jest.fn();

        mockVerifyAdminToken.mockReturnValue({ id: "admin_1", role: "admin", jti: "jti_1" });
        mockValidateAdminSession.mockResolvedValue({ id: "session_1" });
        mockGetAdminById.mockResolvedValue({
            _id: { toString: () => "admin_1" },
            status: "live",
            role: "admin",
            permissions: ["users:read"],
            firstName: "Ops",
            lastName: "Lead",
            email: "ops@example.com",
        });

        await requireAdmin(req, res, next);

        expect(next).toHaveBeenCalledTimes(1);
        expect(req.user).toEqual(
            expect.objectContaining({
                _id: expect.anything(),
                id: "admin_1",
                role: "admin",
                isAdmin: true,
                firstName: "Ops",
                lastName: "Lead",
                permissions: ["users:read"],
            })
        );
    });

    it("grants mapped permission access for role fallback", () => {
        const req = {
            user: { role: "admin", permissions: [] },
            originalUrl: "/api/v1/admin/users",
        } as any;
        const res = createMockRes();
        const next = jest.fn();

        const middleware = requirePermission("users:read");
        middleware(req, res, next);

        expect(next).toHaveBeenCalledTimes(1);
    });

    it("grants chat moderation read access through role fallback", () => {
        const req = {
            user: { role: "moderator", permissions: [] },
            originalUrl: "/api/v1/admin/chat/list",
        } as any;
        const res = createMockRes();
        const next = jest.fn();

        const middleware = requirePermission("chat:read");
        middleware(req, res, next);

        expect(next).toHaveBeenCalledTimes(1);
    });

    it("grants superAdmin role bypass for catalog operations regardless of permission array", () => {
        const req = {
            user: { role: "superAdmin", permissions: [] },
            originalUrl: "/api/v1/admin/catalog/brands/123",
        } as any;
        const res = createMockRes();
        const next = jest.fn();

        const middleware = requirePermission("catalog:write");
        middleware(req, res, next);

        expect(next).toHaveBeenCalledTimes(1);
    });

    it("grants moderator with explicit catalog:write permission access", () => {
        const req = {
            user: { role: "moderator", permissions: ["catalog:write"] },
            originalUrl: "/api/v1/admin/catalog/brands/123",
        } as any;
        const res = createMockRes();
        const next = jest.fn();

        const middleware = requirePermission("catalog:write");
        middleware(req, res, next);

        expect(next).toHaveBeenCalledTimes(1);
    });

    it("denies unpermitted user access with 403 Forbidden", () => {
        const req = {
            user: { role: "user", permissions: [] },
            originalUrl: "/api/v1/admin/catalog/brands/123",
        } as any;
        const res = createMockRes();
        const next = jest.fn();

        const middleware = requirePermission("catalog:write");
        middleware(req, res, next);

        expect(res.status).toHaveBeenCalledWith(403);
        expect(next).not.toHaveBeenCalled();
    });
});

describe("notification management authorization", () => {
    it.each([
        ["admin", [], true],
        ["super_admin", [], true],
        ["moderator", [NOTIFICATIONS_MANAGE], true],
        ["moderator", ["all", "*"], false],
        ["moderator", [], false],
        [undefined, [], false],
    ] as const)("checks stored role %s and grants %j", (role, permissions, allowed) => {
        const req: Request = Object.assign(Object.create(request), {
            originalUrl: "/api/v1/admin/notifications/history",
            admin: { role, permissions },
            user: { role: role ?? "admin", permissions },
        });
        const res = createMockRes();
        const next = jest.fn();
        requirePermission(NOTIFICATIONS_MANAGE)(req, res, next);
        expect(next).toHaveBeenCalledTimes(allowed ? 1 : 0);
        if (!allowed) expect(res.status).toHaveBeenCalledWith(403);
    });
});
