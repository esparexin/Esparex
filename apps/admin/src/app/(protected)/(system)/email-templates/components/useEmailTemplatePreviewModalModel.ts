"use client";
import { useEffect, useState } from "react";
import { type EmailTemplateDTO, type EmailTemplatePreviewDTO } from "@esparex/contracts";

interface EmailTemplatePreviewModalProps {
    template: EmailTemplateDTO | null;
    isOpen: boolean;
    onClose: () => void;
    onGetPreview: (key: EmailTemplateDTO["key"]) => Promise<EmailTemplatePreviewDTO | null>;
}

export function useEmailTemplatePreviewModalModel({
    template,
    isOpen,
    onClose,
    onGetPreview,
}: EmailTemplatePreviewModalProps) {

    const [preview, setPreview] = useState<EmailTemplatePreviewDTO | null>(null);
    const [loading, setLoading] = useState(false);
    const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">("desktop");
    const [prevKey, setPrevKey] = useState<string | null>(null);

    const currentKey = isOpen && template ? template.key : null;
    if (currentKey !== prevKey) {
        setPrevKey(currentKey);
        setPreview(null);
        setLoading(Boolean(currentKey));
    }

    useEffect(() => {
        if (!isOpen || !template) return;
        let isMounted = true;

        void onGetPreview(template.key).then((res) => {
            if (isMounted) {
                setPreview(res);
                setLoading(false);
            }
        });

        return () => {
            isMounted = false;
        };
    }, [isOpen, template, onGetPreview]);

    return { template, isOpen, onClose, preview, loading, previewMode, setPreviewMode };
}
