import { type EmailTemplateCategory, type EmailTemplateCustomization, type EmailTemplateKey, type EmailTemplateVariable } from '@esparex/contracts';

export interface TemplateDefinition {
    key: EmailTemplateKey;
    name: string;
    category: EmailTemplateCategory;
    description: string;
    trigger: string;
    defaultSubject: string;
    variables: EmailTemplateVariable[];
    renderPreview: (customization?: Partial<EmailTemplateCustomization>) => string;
}
