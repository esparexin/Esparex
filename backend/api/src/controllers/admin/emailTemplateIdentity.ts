import { Request } from 'express';
import { EMAIL_TEMPLATE_KEY, type EmailTemplateKey } from '@esparex/contracts';

type AuthenticatedAdminUser = {
    _id?: string;
    id?: string;
    email?: string;
};

export const getAdminIdentifier = (req: Request): string => {
    const user = req.user as AuthenticatedAdminUser | undefined;
    return user?.email || user?._id || user?.id || 'admin';
};

export const getAdminUserId = (req: Request): string | undefined => {
    const user = req.user as AuthenticatedAdminUser | undefined;
    const id = user?._id || user?.id;
    return id ? String(id) : undefined;
};

export const isValidTemplateKey = (key: unknown): key is EmailTemplateKey => {
    return typeof key === 'string' && Object.values(EMAIL_TEMPLATE_KEY).includes(key as EmailTemplateKey);
};
