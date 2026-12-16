"use client";

export const FCM_TOKEN_STORAGE_KEY = "esparex_fcm_token";

const FCM_REGISTRATION_STORAGE_KEY = "esparex_fcm_registration_v1";

export const readRegistrationCache = (): { userId?: string; token?: string } => {
    if (typeof window === "undefined") {
        return {};
    }

    try {
        const raw = window.localStorage.getItem(FCM_REGISTRATION_STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw) as { userId?: string; token?: string };
        return typeof parsed === "object" && parsed !== undefined ? parsed : {};
    } catch {
        return {};
    }
};

export const writeRegistrationCache = (userId: string, token: string) => {
    if (typeof window === "undefined") {
        return;
    }

    window.localStorage.setItem(FCM_TOKEN_STORAGE_KEY, token);
    window.localStorage.setItem(FCM_REGISTRATION_STORAGE_KEY, JSON.stringify({ userId, token }));
};

export const clearBrowserPushCache = () => {
    if (typeof window === "undefined") {
        return;
    }

    window.localStorage.removeItem(FCM_TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(FCM_REGISTRATION_STORAGE_KEY);
};
