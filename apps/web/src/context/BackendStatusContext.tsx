"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiClient } from "@/lib/api/client";
import { resolveRuntimeApiBaseUrl } from "@/lib/api/runtimeApiBase";

type BackendStatus = {
    isBackendUp: boolean;
    checked: boolean;
    apiBaseUrl: string;
    recheckHealth: () => Promise<void>;
};

const BackendStatusContext = createContext<BackendStatus>({
    isBackendUp: true,
    checked: false,
    apiBaseUrl: "",
    recheckHealth: async () => {},
});

const HEALTH_CHECK_INTERVAL_MS = 2 * 60 * 1000; // re-check every 2 minutes

export function BackendStatusProvider({
    children,
}: {
    children: React.ReactNode;
}) {
    // resolveRuntimeApiBaseUrl() reads env vars — pure, sync, stable across renders.
    // No need for state: derive it directly at render time.
    const apiBaseUrl = useMemo(() => resolveRuntimeApiBaseUrl(), []);
    const [isBackendUp, setIsBackendUp] = useState(true);
    const [checked, setChecked] = useState(false);

    const recheckHealth = useCallback(() => apiClient.checkHealth().then(healthy => {
        setIsBackendUp(healthy);
        setChecked(true);
    }), []);

    useEffect(() => {
        void recheckHealth();
        const interval = setInterval(recheckHealth, HEALTH_CHECK_INTERVAL_MS);
        return () => clearInterval(interval);
    }, [recheckHealth]);

    const value = useMemo(
        () => ({ isBackendUp, checked, apiBaseUrl, recheckHealth }),
        [apiBaseUrl, checked, isBackendUp, recheckHealth]
    );

    return (
        <BackendStatusContext.Provider value={value}>
            {children}
        </BackendStatusContext.Provider>
    );
}

export function useBackendStatus() {
    return useContext(BackendStatusContext);
}
