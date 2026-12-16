import { Request, Response } from 'express';
import { sendTestEmailTemplateSchema, updateEmailTemplateSchema, type EmailTemplateCustomization } from '@esparex/contracts';
import { emailTemplateCatalogService } from '@esparex/core/domains/notifications';
import { emailService } from '@esparex/core/domains/notifications';
import { getSystemConfigForRead, updateSystemConfigSections } from '@esparex/core';
import { sendAdminError, sendSuccessResponse } from '../../utils/adminBaseController';
import { logAdminAction } from '../../utils/adminLogger';
import { isValidTemplateKey, getAdminIdentifier, getAdminUserId } from './emailTemplateIdentity';

export { listEmailTemplates, getEmailTemplate, getEmailTemplatePreview } from './emailTemplateQueries';
/**
 * Saves customizations (subject, headline, note) for a canonical email template.
 */
export const updateEmailTemplate = async (req: Request, res: Response) => {
    try {
        const { key } = req.params;
        if (!isValidTemplateKey(key)) {
            return sendAdminError(req, res, `Invalid email template key: ${String(key)}`, 404);
        }

        const parsed = updateEmailTemplateSchema.parse(req.body);
        const config = await getSystemConfigForRead();
        const existingCustomizations = ((config.emailTemplates || []) as EmailTemplateCustomization[]).filter(
            (c) => c.key !== key
        );

        const updatedCustomization: EmailTemplateCustomization = {
            key,
            subject: parsed.subject?.trim(),
            customHeadline: parsed.customHeadline?.trim(),
            customNote: parsed.customNote?.trim(),
            updatedAt: new Date().toISOString(),
            updatedBy: getAdminIdentifier(req),
        };

        const nextCustomizations = [...existingCustomizations, updatedCustomization];
        await updateSystemConfigSections({ emailTemplates: nextCustomizations }, getAdminUserId(req));

        await logAdminAction({
            req,
            action: 'UPDATE_EMAIL_TEMPLATE',
            targetType: 'Config',
            targetId: `emailTemplates.${key}`,
            metadata: { key, updates: parsed }
        });

        const updatedTemplate = emailTemplateCatalogService.getTemplateByKey(key, nextCustomizations);
        sendSuccessResponse(res, updatedTemplate, 'Email template customized successfully');
    } catch (error) {
        return sendAdminError(req, res, error);
    }
};

/**
 * Resets customizations for an email template back to default system layout.
 */
export const resetEmailTemplate = async (req: Request, res: Response) => {
    try {
        const { key } = req.params;
        if (!isValidTemplateKey(key)) {
            return sendAdminError(req, res, `Invalid email template key: ${String(key)}`, 404);
        }

        const config = await getSystemConfigForRead();
        const nextCustomizations = ((config.emailTemplates || []) as EmailTemplateCustomization[]).filter(
            (c) => c.key !== key
        );

        await updateSystemConfigSections({ emailTemplates: nextCustomizations }, getAdminUserId(req));

        await logAdminAction({
            req,
            action: 'RESET_EMAIL_TEMPLATE',
            targetType: 'Config',
            targetId: `emailTemplates.${key}`,
            metadata: { key }
        });

        const resetTemplate = emailTemplateCatalogService.getTemplateByKey(key, nextCustomizations);
        sendSuccessResponse(res, resetTemplate, 'Email template restored to system defaults');
    } catch (error) {
        return sendAdminError(req, res, error);
    }
};

/**
 * Dispatches a live test email rendered with the specified template & customizations.
 */
export const sendTestEmailTemplate = async (req: Request, res: Response) => {
    try {
        const { key } = req.params;
        if (!isValidTemplateKey(key)) {
            return sendAdminError(req, res, `Invalid email template key: ${String(key)}`, 404);
        }

        const parsed = sendTestEmailTemplateSchema.parse(req.body);

        // Pre-flight check SMTP credentials
        const verifyResult = await emailService.verify();
        if (!verifyResult.ok) {
            const diagnostic = verifyResult.error || 'SMTP credentials are not configured or email is disabled in settings';
            return sendAdminError(req, res, `SMTP verification failed: ${diagnostic}`, 400);
        }

        const preview = emailTemplateCatalogService.generatePreview(key, parsed.customization);
        const result = await emailService.send({
            to: parsed.recipientEmail,
            subject: `[TEST] ${preview.subject}`,
            html: preview.html,
        });

        if (!result.success) {
            const detail = result.errorMessage || result.skippedReason || 'Delivery failure';
            return sendAdminError(req, res, `SMTP send failed: ${detail}`, 502);
        }

        await logAdminAction({
            req,
            action: 'SEND_TEST_EMAIL_TEMPLATE',
            targetType: 'Config',
            targetId: `emailTemplates.${key}`,
            metadata: { key, recipient: parsed.recipientEmail, messageId: result.messageId }
        });

        sendSuccessResponse(
            res,
            { recipient: parsed.recipientEmail, messageId: result.messageId },
            `Test email dispatched to ${parsed.recipientEmail}`
        );
    } catch (error) {
        return sendAdminError(req, res, error);
    }
};
