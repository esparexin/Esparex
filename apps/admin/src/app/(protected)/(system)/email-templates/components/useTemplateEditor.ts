"use client";
import { useState } from "react";
import { type EmailTemplateCustomization, type EmailTemplateDTO, type UpdateEmailTemplatePayload } from "@esparex/contracts";

export interface EmailTemplateEditorModalProps {
    template: EmailTemplateDTO | null;
    isOpen: boolean;
    onClose: () => void;
    onSave: (key: EmailTemplateDTO["key"], payload: UpdateEmailTemplatePayload) => Promise<boolean>;
    onReset: (key: EmailTemplateDTO["key"]) => Promise<boolean>;
    onSendTest: (
        key: EmailTemplateDTO["key"],
        recipientEmail: string,
        customization?: Partial<EmailTemplateCustomization>
    ) => Promise<boolean>;
}

export function useTemplateEditor({
    template,
    isOpen,
    onClose,
    onSave,
    onReset,
    onSendTest,
}: EmailTemplateEditorModalProps) {

    const [subject, setSubject] = useState("");
    const [customHeadline, setCustomHeadline] = useState("");
    const [customNote, setCustomNote] = useState("");
    const [testEmail, setTestEmail] = useState("");
    const [saving, setSaving] = useState(false);
    const [resetting, setResetting] = useState(false);
    const [sendingTest, setSendingTest] = useState(false);

    const [prevTemplateKey, setPrevTemplateKey] = useState<string | null>(null);

    if (template && template.key !== prevTemplateKey) {
        setPrevTemplateKey(template.key);
        setSubject(template.customSubject || template.defaultSubject || "");
        setCustomHeadline(template.customHeadline || "");
        setCustomNote(template.customNote || "");
    }

    if (!template) return null;

    const handleCopyVariable = (varName: string) => {
        void navigator.clipboard.writeText(`{{${varName}}}`);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        const success = await onSave(template.key, {
            subject: subject.trim(),
            customHeadline: customHeadline.trim() || undefined,
            customNote: customNote.trim() || undefined,
        });
        setSaving(false);
        if (success) onClose();
    };

    const handleReset = async () => {
        setResetting(true);
        const success = await onReset(template.key);
        setResetting(false);
        if (success) onClose();
    };

    const handleTest = async () => {
        if (!testEmail || !testEmail.includes("@")) return;
        setSendingTest(true);
        await onSendTest(template.key, testEmail.trim(), {
            subject: subject.trim() || undefined,
            customHeadline: customHeadline.trim() || undefined,
            customNote: customNote.trim() || undefined,
        });
        setSendingTest(false);
    };

    return {
        template, isOpen, onClose, subject, setSubject, customHeadline, setCustomHeadline, customNote,
        setCustomNote, testEmail, setTestEmail, saving, resetting, sendingTest, handleCopyVariable,
        handleSave, handleReset, handleTest,
    };
}
