import { Request, Response } from 'express';
import { type EmailTemplateCustomization } from '@esparex/contracts';
import { emailTemplateCatalogService } from '@esparex/core/domains/notifications';
import { getSystemConfigForRead } from '@esparex/core';
import { sendAdminError, sendSuccessResponse } from '../../utils/adminBaseController';
import { isValidTemplateKey } from './emailTemplateIdentity';

/**
 * Lists all registered canonical email templates with merged system customizations.
 */
export const listEmailTemplates = async (req: Request, res: Response) => {
    try {
        const config = await getSystemConfigForRead();
        const customizations = (config.emailTemplates || []) as EmailTemplateCustomization[];
        const templates = emailTemplateCatalogService.getAllTemplates(customizations);

        sendSuccessResponse(res, templates);
    } catch (error) {
        return sendAdminError(req, res, error);
    }
};

/**
 * Retrieves a single email template by key.
 */
export const getEmailTemplate = async (req: Request, res: Response) => {
    try {
        const { key } = req.params;
        if (!isValidTemplateKey(key)) {
            return sendAdminError(req, res, `Invalid email template key: ${String(key)}`, 404);
        }

        const config = await getSystemConfigForRead();
        const customizations = (config.emailTemplates || []) as EmailTemplateCustomization[];
        const template = emailTemplateCatalogService.getTemplateByKey(key, customizations);

        if (!template) {
            return sendAdminError(req, res, `Email template not found: ${key}`, 404);
        }

        sendSuccessResponse(res, template);
    } catch (error) {
        return sendAdminError(req, res, error);
    }
};

/**
 * Generates an HTML live preview for an email template, optionally with live customization overrides.
 */
export const getEmailTemplatePreview = async (req: Request, res: Response) => {
    try {
        const { key } = req.params;
        if (!isValidTemplateKey(key)) {
            return sendAdminError(req, res, `Invalid email template key: ${String(key)}`, 404);
        }

        const overrides = (req.body && typeof req.body === 'object' ? req.body : {}) as Partial<EmailTemplateCustomization>;
        const preview = emailTemplateCatalogService.generatePreview(key, overrides);

        sendSuccessResponse(res, preview);
    } catch (error) {
        return sendAdminError(req, res, error);
    }
};
