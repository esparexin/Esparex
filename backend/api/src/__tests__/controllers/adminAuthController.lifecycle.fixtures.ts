import crypto from "crypto";
import type { Request, Response } from "express";

jest.mock("@esparex/core/models/Admin", () => ({
    __esModule: true,
    default: {
        findOne: jest.fn(),
        findById: jest.fn(),
        updateOne: jest.fn(),
    },
}));

jest.mock("@esparex/core/utils/systemConfigHelper", () => ({
    __esModule: true,
    getSystemConfigDoc: jest.fn().mockResolvedValue({}),
}));

jest.mock("@esparex/core/utils/cookieHelper", () => ({
    __esModule: true,
    getAdminCookieOptions: jest.fn(() => ({
        path: "/api/v1/admin",
    })),
    getAuthCookieOptions: jest.fn(() => ({
        path: "/",
    })),
}));

jest.mock("@esparex/core/utils/auth", () => ({
    __esModule: true,

    comparePassword: jest.fn().mockResolvedValue(true),

    generateAdminToken: jest.fn(() => "jwt_admin_token"),

    verifyAdminToken: jest.fn(() => ({
        id: "507f1f77bcf86cd799439011",
        role: "admin",
        jti: "session_jti_1",
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600,
        sub: "507f1f77bcf86cd799439011",
    })),
}));

jest.mock("@esparex/core/domains/identity", () => ({
    __esModule: true,

    createAdminSession: jest.fn().mockResolvedValue(undefined),

    revokeAdminSession: jest.fn().mockResolvedValue(undefined),

    revokeAdminSessionsForAdmin: jest.fn().mockResolvedValue(undefined),

    getAdminSessionTtlMs: jest.fn(
        () => 8 * 60 * 60 * 1000
    ),
}));

jest.mock("@esparex/core/domains/notifications", () => ({
    __esModule: true,
    emailService: {
        sendEmail: jest.fn().mockResolvedValue(true),
    },
    renderPasswordResetEmail: jest.fn(({ resetUrl }) => `<html>password reset: ${resetUrl}</html>`),
}));

jest.mock("../../utils/adminLogger", () => ({
    __esModule: true,

    logAdminAction: jest.fn().mockResolvedValue(undefined),
}));

import { Admin } from "@esparex/core";
import { USER_STATUS } from "@esparex/contracts";
import {
    revokeAdminSessionsForAdmin,
} from "@esparex/core/domains/identity";

import { emailService } from "@esparex/core/domains/notifications";
import {
    adminLogin,
    forgotPassword,
    resetPassword,
} from "../../controllers/admin/system/adminAuthController";

const createMockRes = (
    req?: Partial<Request>
) => {
    const res = {
        status: jest.fn().mockReturnThis(),

        json: jest.fn().mockReturnThis(),

        cookie: jest.fn(),

        clearCookie: jest.fn(),
    } as any;

    if (req) {
        res.req = req as Request;
    }

    return res;
};

const mockAdmin =
    Admin as any;

const mockRevokeAdminSessionsForAdmin =
    revokeAdminSessionsForAdmin as jest.Mock;

export {
    USER_STATUS,
    mockAdmin,
    createMockRes,
    adminLogin,
    forgotPassword,
    emailService,
    crypto,
    resetPassword,
    mockRevokeAdminSessionsForAdmin
};
