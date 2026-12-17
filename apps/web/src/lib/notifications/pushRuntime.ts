"use client";
import { isNativeShell } from "@/lib/runtime/nativeShell";

type FirebaseWebConfig = {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket: string;
    messagingSenderId: string;
    appId: string;
    measurementId?: string;
    vapidKey: string;
};

export const getFirebaseWebConfig = (): FirebaseWebConfig | null => {
    const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
    const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim();
    const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
    const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim();
    const messagingSenderId = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim();
    const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim();
    const measurementId = process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID?.trim();
    const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY?.trim();

    if (!apiKey || !authDomain || !projectId || !storageBucket || !messagingSenderId || !appId || !vapidKey) {
        return null;
    }

    return {
        apiKey,
        authDomain,
        projectId,
        storageBucket,
        messagingSenderId,
        appId,
        ...(measurementId ? { measurementId } : {}),
        vapidKey,
    };
};

export const isBrowserPushSupported = () =>
    typeof window !== "undefined" &&
    typeof navigator !== "undefined" &&
    !isNativeShell() &&
    window.isSecureContext &&
    "Notification" in window &&
    "serviceWorker" in navigator;

export const isBrowserPushConfigured = () => getFirebaseWebConfig() !== undefined;

export const waitForServiceWorkerReady = async (timeoutMs = 5000): Promise<ServiceWorkerRegistration | null> => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
        return null;
    }

    const existing = await navigator.serviceWorker.getRegistration();
    if (existing?.active) {
        return existing;
    }

    return await new Promise((resolve) => {
        let settled = false;
        const finish = (value: ServiceWorkerRegistration | null) => {
            if (settled) return;
            settled = true;
            resolve(value);
        };

        const timer = window.setTimeout(() => finish(null), timeoutMs);

        navigator.serviceWorker.ready
            .then((registration) => {
                window.clearTimeout(timer);
                finish(registration);
            })
            .catch(() => {
                window.clearTimeout(timer);
                finish(null);
            });
    });
};

export const getMessagingRuntime = async () => {
    const config = getFirebaseWebConfig();
    if (!config || !isBrowserPushSupported()) {
        return null;
    }

    const [{ getApps, initializeApp }, messagingModule] = await Promise.all([
        import("firebase/app"),
        import("firebase/messaging"),
    ]);

    const supported = await messagingModule.isSupported().catch(() => false);
    if (!supported) {
        return null;
    }

    const existingApp = getApps()[0];
    const app =
        existingApp ??
        initializeApp({
            apiKey: config.apiKey,
            authDomain: config.authDomain,
            projectId: config.projectId,
            storageBucket: config.storageBucket,
            messagingSenderId: config.messagingSenderId,
            appId: config.appId,
            ...(config.measurementId ? { measurementId: config.measurementId } : {}),
        });

    return {
        config,
        module: messagingModule,
        messaging: messagingModule.getMessaging(app),
    };
};
