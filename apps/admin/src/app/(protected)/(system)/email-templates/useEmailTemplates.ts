"use client";
import { useMemo, useState } from "react";
import { EMAIL_TEMPLATE_CATEGORY, type EmailTemplateCategory, type EmailTemplateDTO } from "@esparex/contracts";
import { useAdminEmailTemplates } from "@/hooks/useAdminEmailTemplates";

export const CATEGORIES: Array<EmailTemplateCategory | "ALL"> = [
    "ALL",
    EMAIL_TEMPLATE_CATEGORY.LISTINGS,
    EMAIL_TEMPLATE_CATEGORY.BUSINESSES,
    EMAIL_TEMPLATE_CATEGORY.BILLING,
    EMAIL_TEMPLATE_CATEGORY.AUTHENTICATION,
    EMAIL_TEMPLATE_CATEGORY.SYSTEM,
];

export function useEmailTemplates() {

    const {
        templates,
        loading,
        refreshing,
        error,
        loadTemplates,
        updateTemplate,
        resetTemplate,
        getPreview,
        sendTestEmail,
    } = useAdminEmailTemplates();

    const [selectedCategory, setSelectedCategory] = useState<EmailTemplateCategory | "ALL">("ALL");
    const [searchQuery, setSearchQuery] = useState("");
    const [previewingTemplate, setPreviewingTemplate] = useState<EmailTemplateDTO | null>(null);
    const [editingTemplate, setEditingTemplate] = useState<EmailTemplateDTO | null>(null);

    // Filter templates by category and search term
    const filteredTemplates = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        return templates.filter((tpl) => {
            const matchesCategory =
                selectedCategory === "ALL" || tpl.category === selectedCategory;
            if (!matchesCategory) return false;

            if (!query) return true;
            return (
                tpl.name.toLowerCase().includes(query) ||
                tpl.key.toLowerCase().includes(query) ||
                tpl.subject.toLowerCase().includes(query) ||
                tpl.trigger.toLowerCase().includes(query)
            );
        });
    }, [templates, selectedCategory, searchQuery]);

    // Statistics
    const stats = useMemo(() => {
        const total = templates.length;
        const customized = templates.filter((t) => t.isCustomized).length;
        const systemDefault = total - customized;
        return { total, customized, systemDefault };
    }, [templates]);

    return {
        loading, refreshing, error, loadTemplates, updateTemplate, resetTemplate, getPreview,
        sendTestEmail, selectedCategory, setSelectedCategory, searchQuery, setSearchQuery,
        previewingTemplate, setPreviewingTemplate, editingTemplate, setEditingTemplate,
        filteredTemplates, stats,
    };
}
