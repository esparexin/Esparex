"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { updateProfile } from "@/lib/api/user/users";
import { notify } from "@/lib/feedback";
import { describeWebPushStatus, isBrowserPushConfigured, isBrowserPushSupported, syncBrowserPushRegistration } from "@/lib/notifications/webPush";
import logger from "@/lib/logger";
import { notificationSettingsSchema, type NotificationSettingsValues } from "@esparex/contracts";
import type { User as UserType } from "@esparex/contracts";
import type { ProfileUser } from "../types";

interface SettingsTabProps {
    user: ProfileUser | null;
    onUpdateUser: (userData: UserType) => void;
    setShowDeleteDialog: (show: boolean) => void;
}

export type SettingRowProps = {
    icon: React.ReactNode;
    title: string;
    description?: string;
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
};

export function useSettingsTabModel({
    user,
    onUpdateUser,
    setShowDeleteDialog,
}: SettingsTabProps) {

    const [globalError, setGlobalError] = useState<string | null>(null);

    const form = useForm<NotificationSettingsValues>({
        resolver: zodResolver(notificationSettingsSchema),
        defaultValues: {
            enabled:
                user?.notificationSettings?.enabled ??
                (user?.notificationSettings?.pushNotifications !== false &&
                 user?.notificationSettings?.adUpdates !== false),
            instantAlerts: user?.notificationSettings?.instantAlerts ?? true,
        },
    });

    const handleToggle = async (key: keyof NotificationSettingsValues, value: boolean) => {
        setGlobalError(null);
        const currentValues = form.getValues();
        const newValues: NotificationSettingsValues = {
            ...currentValues,
            [key]: value,
        };

        form.setValue(key, value);

        try {
            if (
                key === "enabled" &&
                value &&
                isBrowserPushSupported() &&
                isBrowserPushConfigured() &&
                window.Notification.permission === "default"
            ) {
                try {
                    await window.Notification.requestPermission();
                } catch {
                    // Handled gracefully
                }
            }

            const updatedUser = await updateProfile({ notificationSettings: newValues });
            if (!updatedUser) {
                setGlobalError("Failed to update notification settings");
                form.setValue(key, !value);
                return;
            }

            onUpdateUser(updatedUser);

            if (key === "enabled" && value) {
                const pushSync = await syncBrowserPushRegistration({
                    user: updatedUser as UserType & { notificationSettings?: { enabled?: boolean; pushNotifications?: boolean } },
                    interactive: false,
                });

                if (pushSync.status === "connected") {
                    notify.success("Notification settings enabled with browser push.");
                } else {
                    notify.success("Notification settings updated.");
                    const pushMessage = pushSync.reason ?? describeWebPushStatus(pushSync.status);
                    if (pushMessage) {
                        notify.info(pushMessage);
                    }
                }
            } else {
                notify.success("Notification setting updated.");
            }
        } catch (err: unknown) {
            logger.error("Update notification settings failed", err);
            form.setValue(key, !value);
            setGlobalError(err instanceof Error ? err.message : "Failed to update notification settings");
        }
    };

    return { setShowDeleteDialog, globalError, form, handleToggle };
}
