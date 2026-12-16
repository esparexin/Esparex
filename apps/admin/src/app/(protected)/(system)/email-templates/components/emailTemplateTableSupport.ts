"use client";
import { EMAIL_TEMPLATE_CATEGORY, type EmailTemplateCategory, type EmailTemplateDTO } from "@esparex/contracts";

export interface EmailTemplateTableProps {
    templates: EmailTemplateDTO[];
    onPreview: (template: EmailTemplateDTO) => void;
    onEdit: (template: EmailTemplateDTO) => void;
    onReset: (key: EmailTemplateDTO["key"]) => void;
}

export const getCategoryBadgeVariant = (category: EmailTemplateCategory) => {
    switch (category) {
        case EMAIL_TEMPLATE_CATEGORY.LISTINGS:
            return "secondary";
        case EMAIL_TEMPLATE_CATEGORY.BUSINESSES:
            return "default";
        case EMAIL_TEMPLATE_CATEGORY.BILLING:
            return "outline";
        case EMAIL_TEMPLATE_CATEGORY.AUTHENTICATION:
            return "secondary";
        case EMAIL_TEMPLATE_CATEGORY.SYSTEM:
            return "outline";
        default:
            return "secondary";
    }
};
