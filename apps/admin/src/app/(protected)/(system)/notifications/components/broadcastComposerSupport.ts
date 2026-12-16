"use client";
import { ADMIN_NOTIFICATION_TOPIC_OPTIONS } from "@esparex/contracts";
import type { NotificationRecipient } from "../hooks/useNotifications";

export interface BroadcastComposerProps {
    sending: boolean;
    title: string;
    setTitle: (val: string) => void;
    body: string;
    setBody: (val: string) => void;
    targetType: "all" | "topic" | "users";
    setTargetType: (val: "all" | "topic" | "users") => void;
    targetValue: string;
    setTargetValue: (val: string) => void;
    actionUrl: string;
    setActionUrl: (val: string) => void;
    sendAt: string;
    setSendAt: (val: string) => void;
    handleSend: (e: React.FormEvent) => void;
    error: string;
    success: string;

    // Recipients
    recipientQuery: string;
    setRecipientQuery: (val: string) => void;
    recipientResults: NotificationRecipient[];
    recipientSearchLoading: boolean;
    recipientSearchError: string;
    selectedUsers: NotificationRecipient[];
    addRecipient: (user: NotificationRecipient) => void;
    removeRecipient: (id: string) => void;
}

export const DEFAULT_TOPIC = ADMIN_NOTIFICATION_TOPIC_OPTIONS[0]?.value ?? "";
