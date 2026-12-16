import { Request } from 'express';
import { EMAIL_TEMPLATE_KEY, type EmailTemplateKey } from '@esparex/contracts';
import { getActorId } from '../../utils/adminBaseController';

export const getAdminIdentifier = (req: Request): string =>
    (req.user as { email?: string })?.email || getActorId(req) || 'admin';

export const getAdminUserId = (req: Request): string | undefined =>
    getActorId(req) || undefined;

export const isValidTemplateKey = (key: unknown): key is EmailTemplateKey => {
    return typeof key === 'string' && Object.values(EMAIL_TEMPLATE_KEY).includes(key as EmailTemplateKey);
};
