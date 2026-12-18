import { EMAIL_TEMPLATE_CATEGORY, EMAIL_TEMPLATE_KEY, type EmailTemplateKey } from '@esparex/contracts';
import { renderBusinessApprovedEmail, renderBusinessExpiredEmail, renderBusinessExpiryAlertEmail, renderBusinessRejectedEmail, renderBusinessRenewedEmail } from '../templates/EmailLayout';
import { type TemplateDefinition } from './emailTemplateRegistryTypes';

export const businessTemplates = {
    [EMAIL_TEMPLATE_KEY.BUSINESS_EXPIRY_ALERT]: {
        key: EMAIL_TEMPLATE_KEY.BUSINESS_EXPIRY_ALERT,
        name: 'Business Membership Expiry Warning',
        category: EMAIL_TEMPLATE_CATEGORY.BUSINESSES,
        description: 'Sent 7 days before business profile subscription expires to prevent storefront deactivation.',
        trigger: 'Subscription renewal alert cron job (7-day advance notice)',
        defaultSubject: 'Urgent: Business Profile Expiring in {{daysLeft}} Days — {{businessName}}',
        variables: [
            { name: 'businessName', description: 'Registered business name', example: 'Autotech Spares & Accessories' },
            { name: 'daysLeft', description: 'Days remaining before expiration', example: '7' },
            { name: 'expiryDate', description: 'Subscription expiration date', example: '05 Oct 2026' },
            { name: 'renewUrl', description: 'Direct business renewal checkout URL', example: 'https://esparex.in/dealers/membership/renew' },
        ],
        renderPreview: (customization) => renderBusinessExpiryAlertEmail({
            businessName: customization?.customHeadline || 'Autotech Spares & Accessories',
            daysLeft: 7,
            expiryDate: '05 Oct 2026',
            renewUrl: 'https://esparex.in/dealers/membership/renew',
        }),
    },

    [EMAIL_TEMPLATE_KEY.BUSINESS_APPROVED]: {
        key: EMAIL_TEMPLATE_KEY.BUSINESS_APPROVED,
        name: 'Business Storefront Approved',
        category: EMAIL_TEMPLATE_CATEGORY.BUSINESSES,
        description: 'Sent to dealer or business owner when their business storefront profile and GST docs are approved.',
        trigger: 'Admin verifies business KYC and approves profile',
        defaultSubject: 'Congratulations! Your Business Storefront is Approved: {{businessName}}',
        variables: [
            { name: 'businessName', description: 'Registered business storefront name', example: 'Supreme Auto Components' },
            { name: 'manageUrl', description: 'Direct business management URL', example: 'https://esparex.in/dealers/supreme-auto-components' },
        ],
        renderPreview: (customization) => renderBusinessApprovedEmail({
            businessName: customization?.customHeadline || 'Supreme Auto Components',
            manageUrl: 'https://esparex.in/dealers/supreme-auto-components',
        }),
    },

    [EMAIL_TEMPLATE_KEY.BUSINESS_REJECTED]: {
        key: EMAIL_TEMPLATE_KEY.BUSINESS_REJECTED,
        name: 'Business Profile Verification Rejected',
        category: EMAIL_TEMPLATE_CATEGORY.BUSINESSES,
        description: 'Sent when dealer business application is rejected with required clarification steps.',
        trigger: 'Admin rejects business verification due to incomplete KYC/GST',
        defaultSubject: 'Verification Update for Business: {{businessName}}',
        variables: [
            { name: 'businessName', description: 'Submitted business name', example: 'Express Car Mechanics' },
            { name: 'rejectionReason', description: 'Reason for verification rejection', example: 'GSTIN certificate provided does not match legal entity name.' },
            { name: 'applyUrl', description: 'Link to update KYC documentation', example: 'https://esparex.in/dealers/register/kyc' },
        ],
        renderPreview: (customization) => renderBusinessRejectedEmail({
            businessName: customization?.customHeadline || 'Express Car Mechanics',
            rejectionReason: customization?.customNote || 'GSTIN certificate provided does not match legal entity name.',
            applyUrl: 'https://esparex.in/dealers/register/kyc',
        }),
    },

    [EMAIL_TEMPLATE_KEY.BUSINESS_EXPIRED]: {
        key: EMAIL_TEMPLATE_KEY.BUSINESS_EXPIRED,
        name: 'Business Membership Expired',
        category: EMAIL_TEMPLATE_CATEGORY.BUSINESSES,
        description: 'Sent when business subscription has ended and storefront is converted to read-only/unverified.',
        trigger: 'Subscription expiry cron marks dealer status as EXPIRED',
        defaultSubject: 'Your Business Subscription Has Expired — {{businessName}}',
        variables: [
            { name: 'businessName', description: 'Business name', example: 'Royal Motor Works' },
            { name: 'renewUrl', description: 'Storefront re-activation link', example: 'https://esparex.in/dealers/membership/renew' },
        ],
        renderPreview: (customization) => renderBusinessExpiredEmail({
            businessName: customization?.customHeadline || 'Royal Motor Works',
            renewUrl: 'https://esparex.in/dealers/membership/renew',
        }),
    },

    [EMAIL_TEMPLATE_KEY.BUSINESS_RENEWED]: {
        key: EMAIL_TEMPLATE_KEY.BUSINESS_RENEWED,
        name: 'Business Membership Renewed',
        category: EMAIL_TEMPLATE_CATEGORY.BUSINESSES,
        description: 'Sent upon successful payment renewal extending business membership validity.',
        trigger: 'Renewal invoice settled and business validity period updated',
        defaultSubject: 'Business Membership Renewed Successfully — {{businessName}}',
        variables: [
            { name: 'businessName', description: 'Business name', example: 'Royal Motor Works' },
            { name: 'expiresAt', description: 'New membership expiry date', example: '28 Sep 2027' },
            { name: 'manageUrl', description: 'Direct link to dealer dashboard', example: 'https://esparex.in/dealers/dashboard' },
        ],
        renderPreview: (customization) => renderBusinessRenewedEmail({
            businessName: customization?.customHeadline || 'Royal Motor Works',
            expiresAt: '28 Sep 2027',
            manageUrl: 'https://esparex.in/dealers/dashboard',
        }),
    },

} satisfies Partial<Record<EmailTemplateKey, TemplateDefinition>>;
