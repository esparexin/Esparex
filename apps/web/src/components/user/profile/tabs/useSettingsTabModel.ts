"use client";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { notificationSettingsSchema, type NotificationSettingsValues, type User } from "@esparex/contracts";
import { isValidUser } from "@/context/auth/authHelpers";
import { updateProfile } from "@/lib/api/user/users";
import { describeWebPushStatus, isBrowserPushConfigured, isBrowserPushSupported } from "@/lib/notifications/webPush";
import type { ProfileUser } from "../types";

interface SettingsTabProps {
    user: ProfileUser | null;
    onUpdateUser: (userData: User) => void;
    setShowDeleteDialog: (show: boolean) => void;
}

type SaveState =
    | { status: "idle" | "saving" }
    | { status: "failed"; requested: boolean }
    | { status: "saved"; message: string };

async function requestPushPermission() {
    if (!isBrowserPushSupported() || !isBrowserPushConfigured()) return null;
    let permission = window.Notification.permission;
    if (permission === "default") {
        try {
            permission = await window.Notification.requestPermission();
        } catch {
            return describeWebPushStatus("error");
        }
    }
    if (permission === "granted") return null;
    return describeWebPushStatus(permission === "denied" ? "permission-denied" : "permission-default");
}

export function useSettingsTabModel({ user, onUpdateUser, setShowDeleteDialog }: SettingsTabProps) {
    const [save, setSave] = useState<SaveState>({ status: "idle" });
    const pending = useRef(false);
    const settings = user?.notificationSettings;
    const form = useForm<NotificationSettingsValues>({
        resolver: zodResolver(notificationSettingsSchema),
        defaultValues: {
            enabled: settings?.enabled ?? (settings?.pushNotifications !== false && settings?.adUpdates !== false),
        },
    });

    const handleToggle = async (enabled: boolean) => {
        if (!user || pending.current || enabled === form.getValues("enabled")) return;
        pending.current = true;
        setSave({ status: "saving" });
        let updated: User | null;
        try {
            // The endpoint replaces the preference object. Keep optional channel choices, including false.
            const requested = { ...settings, enabled };
            const notice = enabled && settings?.pushNotifications !== false ? await requestPushPermission() : null;
            updated = await updateProfile({ notificationSettings: requested }, { silent: true, maxRetries: 0 });
            const result = notificationSettingsSchema.safeParse(updated?.notificationSettings);
            if (!isValidUser(updated) || updated.id !== user.id || typeof updated.isPhoneVerified !== "boolean"
                || !result.success || result.data.enabled !== enabled
                || (requested.instantAlerts !== undefined && result.data.instantAlerts !== requested.instantAlerts)) {
                setSave({ status: "failed", requested: enabled });
                return;
            }

            form.reset(result.data);
            const message = enabled ? "Notifications turned on." : "Notifications turned off.";
            setSave({ status: "saved", message: notice ? message + " " + notice : message });
        } catch {
            setSave({ status: "failed", requested: enabled });
            return;
        } finally {
            pending.current = false;
        }
        // AppBootstrapProvider synchronizes push registration after the account refresh.
        onUpdateUser(updated);
    };

    return { setShowDeleteDialog, form, save, handleToggle };
}
