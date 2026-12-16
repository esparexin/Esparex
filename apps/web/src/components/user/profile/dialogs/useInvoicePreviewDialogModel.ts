"use client";
import { useEffect, useState, useRef } from "react";
import { fetchInvoiceHtml, downloadInvoiceFile } from "@/lib/api/user/payments";
import { notify } from "@/lib/feedback";

interface InvoicePreviewDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    orderId: string;
    amount?: number;
    description?: string;
}

export function useInvoicePreviewDialogModel({
    open,
    onOpenChange,
    orderId,
    amount,
    description,
}: InvoicePreviewDialogProps) {

    const [html, setHtml] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(false);
    const iframeRef = useRef<HTMLIFrameElement>(null);

    const [prevOrderId, setPrevOrderId] = useState<string | null>(null);
    const activeOrderId = open ? orderId : null;
    if (prevOrderId !== activeOrderId) {
        setPrevOrderId(activeOrderId);
        setHtml("");
        setLoading(!!activeOrderId);
    }

    useEffect(() => {
        if (!open || !orderId) return;

        let isSubscribed = true;

        fetchInvoiceHtml(orderId)
            .then((data) => {
                if (isSubscribed) {
                    setHtml(data);
                    setLoading(false);
                }
            })
            .catch(() => {
                if (isSubscribed) {
                    setLoading(false);
                    notify.error("Unable to load invoice preview. Please try downloading directly.");
                }
            });

        return () => {
            isSubscribed = false;
        };
    }, [open, orderId]);

    const handlePrint = () => {
        if (iframeRef.current && iframeRef.current.contentWindow) {
            iframeRef.current.contentWindow.print();
        } else {
            window.print();
        }
    };

    const handleDownload = () => {
        void downloadInvoiceFile(orderId);
    };

    return {
        open, onOpenChange, orderId, amount, description, html, loading, iframeRef, handlePrint,
        handleDownload,
    };
}
