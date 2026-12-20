import type { Request, Response } from 'express';
import { EMAIL_TEMPLATE_KEY } from '@esparex/contracts';

jest.mock('@esparex/core/domains/admin/application/SystemConfigService', () => ({
    __esModule: true,
    getSystemConfigForRead: jest.fn(),
    updateSystemConfigSections: jest.fn(),
}));

jest.mock('@esparex/core/domains/notifications/application/EmailService', () => ({
    __esModule: true,
    emailService: {
        verify: jest.fn(),
        send: jest.fn(),
    },
}));

jest.mock('../../utils/adminLogger', () => ({
    __esModule: true,
    logAdminAction: jest.fn().mockResolvedValue(undefined),
}));

import * as controller from '../../controllers/admin/adminEmailTemplateController';
import * as systemConfigService from '@esparex/core';
import { emailService } from '@esparex/core/domains/notifications';

interface MockResponse {
    status: jest.Mock;
    json: jest.Mock;
    req?: unknown;
}

const makeRes = (req?: unknown): Response => {
    const res: MockResponse = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis(),
        req,
    };
    return res as any;
};

const makeReq = (data: {
    params?: Record<string, string>;
    body?: Record<string, unknown>;
    user?: { _id?: string; email?: string };
} = {}): Request => {
    return {
        params: {},
        body: {},
        ...data,
    } as any;
};

export {
    systemConfigService,
    emailService,
    EMAIL_TEMPLATE_KEY,
    makeReq,
    makeRes,
    controller
};
