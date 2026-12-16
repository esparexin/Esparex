"use client";
import type { User } from "@esparex/contracts";
import { notificationApi } from "@/lib/api/user/notifications";
import { clearBrowserPushCache, readRegistrationCache, FCM_TOKEN_STORAGE_KEY, writeRegistrationCache } from './pushRegistrationCache';
import { isBrowserPushSupported, getMessagingRuntime, getFirebaseWebConfig, waitForServiceWorkerReady } from './pushRuntime';

export { isBrowserPushSupported, isBrowserPushConfigured } from './pushRuntime';
export { clearBrowserPushCache } from './pushRegistrationCache';
type WebPushStatus =
    | "connected"
    | "disabled"
    | "unsupported"
    | "unconfigured"
    | "permission-default"
    | "permission-denied"
    | "no-token"
    | "error";

type PushCapableUser = User & {
    notificationSettings?: {
        pushNotifications?: boolean;
    };
};

type SyncBrowserPushOptions = {
    user: PushCapableUser | null | undefined;
    interactive?: boolean;
};

type SyncBrowserPushResult = {
    status: WebPushStatus;
    reason?: string;
};

let foregroundListenerAttached = false;

export const describeWebPushStatus = (status: WebPushStatus): string | null => {
    switch (status) {
        case "connected":
            return "Browser push is enabled for this account.";
        case "disabled":
            return "Push delivery is turned off in your notification settings.";
        case "unconfigured":
            return "Browser push is not configured for this web environment yet.";
        case "unsupported":
            return "Browser push is not supported on this device, browser, or connection.";
        case "permission-default":
            return "Allow browser notifications to enable push delivery on web.";
        case "permission-denied":
            return "Browser notifications are blocked for this site. Enable them in browser settings.";
        case "no-token":
            return "The browser did not issue a push token. Try again after reloading the page.";
        case "error":
            return "Browser push could not be connected right now.";
        default:
            return null;
    }
};

export const syncBrowserPushRegistration = async ({
    user,
    interactive = false,
}: SyncBrowserPushOptions): Promise<SyncBrowserPushResult> => {
    if (!user?.id) {
        return { status: "unsupported" };
    }

    if (
        user.notificationSettings?.enabled === false ||
        user.notificationSettings?.pushNotifications === false
    ) {
        clearBrowserPushCache();
        return { status: "disabled" };
    }

    if (!isBrowserPushSupported()) {
        return {
            status: "unsupported",
            reason: describeWebPushStatus("unsupported") ?? undefined,
        };
    }

    const runtime = await getMessagingRuntime();
    if (!runtime) {
        return {
            status: getFirebaseWebConfig() ? "unsupported" : "unconfigured",
            reason: getFirebaseWebConfig()
                ? describeWebPushStatus("unsupported") ?? undefined
                : describeWebPushStatus("unconfigured") ?? undefined,
        };
    }

    let permission = window.Notification.permission;
    if (permission === "default" && interactive) {
        permission = await window.Notification.requestPermission();
    }

    if (permission === "default") {
        return {
            status: "permission-default",
            reason: describeWebPushStatus("permission-default") ?? undefined,
        };
    }

    if (permission !== "granted") {
        return {
            status: "permission-denied",
            reason: describeWebPushStatus("permission-denied") ?? undefined,
        };
    }

    const registration = await waitForServiceWorkerReady();
    if (!registration) {
        return {
            status: "unsupported",
            reason: "The web push service worker is not active yet.",
        };
    }

    try {
        const token = await runtime.module.getToken(runtime.messaging, {
            vapidKey: runtime.config.vapidKey,
            serviceWorkerRegistration: registration,
        });

        if (!token) {
            clearBrowserPushCache();
            return {
                status: "no-token",
                reason: describeWebPushStatus("no-token") ?? undefined,
            };
        }

        const cached = readRegistrationCache();
        if (cached.userId === user.id && cached.token === token) {
            window.localStorage.setItem(FCM_TOKEN_STORAGE_KEY, token);
            return { status: "connected" };
        }

        await notificationApi.registerToken(token, "web");
        writeRegistrationCache(user.id, token);

        return { status: "connected" };
    } catch {
        return {
            status: "error",
            reason: describeWebPushStatus("error") ?? undefined,
        };
    }
};

export const ensureForegroundPushListener = async (onNotification: () => void) => {
    if (foregroundListenerAttached || !isBrowserPushSupported()) {
        return;
    }

    const runtime = await getMessagingRuntime();
    if (!runtime) {
        return;
    }

    foregroundListenerAttached = true;
    runtime.module.onMessage(runtime.messaging, () => {
        onNotification();
    });
};
