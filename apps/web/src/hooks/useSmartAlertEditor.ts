"use client";
import { useState, useEffect, useCallback } from "react";
import { listSavedSearches } from "@/lib/api/user/savedSearches";
import { fetchSmartAlertsWithQuota, fetchSmartAlertQuota, createSmartAlert as createSmartAlertApi, updateSmartAlert as updateSmartAlertApi } from "@/lib/api/user/smartAlerts";
import type { SavedSearch } from "@/lib/api/user/savedSearches";
import { smartAlertBodyBaseSchema, type SmartAlertUpdatePayload, type SmartAlertCreatePayload, type SmartAlertQuotaDTO } from "@esparex/contracts";
import type { SmartAlertFieldErrors, SmartAlertFormData, SmartAlertItem } from "@/components/user/profile/types";
import type { Location as AppLocation } from "@/lib/api/user/locations";
import { type SmartAlert, createInitialSmartAlertForm, emptySmartAlertFieldErrors } from "./smartAlertHelpers";

export type SmartAlertLocationSelection = Pick<
  AppLocation,
  "id" | "locationId" | "name" | "display" | "city" | "coordinates"
>;

export function useSmartAlertEditor(enabled = true) {

    const [smartAlerts, setSmartAlerts] = useState<SmartAlert[]>([]);
    const [quota, setQuota] = useState<SmartAlertQuotaDTO | null>(null);
    const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);
    const [isInitialLoading, setIsInitialLoading] = useState(false);
    const [isMutating, setIsMutating] = useState(false);
    const loading = isInitialLoading;

    // Form states
    const [smartAlertForm, setSmartAlertForm] = useState<SmartAlertFormData>(createInitialSmartAlertForm);
    const [smartAlertErrors, setSmartAlertErrors] = useState<SmartAlertFieldErrors>(emptySmartAlertFieldErrors);
    const [smartAlertGlobalError, setSmartAlertGlobalError] = useState<string | null>(null);
    const [editingAlertId, setEditingAlertId] = useState<string | null>(null);

    const refreshQuota = useCallback(async () => {
        const q = await fetchSmartAlertQuota();
        if (q) setQuota(q);
    }, []);

    // Fetch alerts, quota, and saved searches on mount
    useEffect(() => {
        if (!enabled) return undefined;

        const timeoutId = setTimeout(() => {
            setIsInitialLoading(true);
            Promise.all([
                fetchSmartAlertsWithQuota(),
                listSavedSearches()
            ]).then(([{ alerts, quota: fetchedQuota }, searches]) => {
                setSmartAlerts(alerts);
                setQuota(fetchedQuota);
                setSavedSearches(searches);
            }).finally(() => setIsInitialLoading(false));
        }, 0);

        return () => clearTimeout(timeoutId);
    }, [enabled]);

    const resetAlertForm = useCallback(() => {
        setSmartAlertForm(createInitialSmartAlertForm());
        setSmartAlertErrors(emptySmartAlertFieldErrors());
        setSmartAlertGlobalError(null);
        setEditingAlertId(null);
    }, []);

    const updateSmartAlertForm = useCallback((updates: Partial<SmartAlertFormData>) => {
        setSmartAlertForm((prev) => ({ ...prev, ...updates }));
        const clearedErrors: Partial<SmartAlertFieldErrors> = {};
        for (const key of Object.keys(updates)) {
            if (key in emptySmartAlertFieldErrors()) {
                (clearedErrors as Record<string, string | undefined>)[key] = undefined;
            }
        }
        setSmartAlertErrors((prev) => ({ ...prev, ...clearedErrors }));
        setSmartAlertGlobalError(null);
    }, []);

    const clearSmartAlertError = useCallback((field: keyof SmartAlertFieldErrors) => {
        setSmartAlertErrors((prev) => ({ ...prev, [field]: undefined }));
        setSmartAlertGlobalError(null);
    }, []);

    // API calls inside
    const createSmartAlertApiCall = useCallback(async (payload: SmartAlertCreatePayload): Promise<{ success: boolean; error?: string }> => {
        try {
            const created = await createSmartAlertApi(payload);
            if (!created) return { success: false, error: 'Failed to create alert' };
            setSmartAlerts(prev => [...prev, created]);
            return { success: true };
        } catch (err) {
            return { success: false, error: err instanceof Error ? err.message : 'Failed to create alert' };
        }
    }, []);

    const updateSmartAlertApiCall = useCallback(async (
        id: string,
        payload: SmartAlertUpdatePayload
    ): Promise<{ success: boolean; error?: string }> => {
        try {
            const updated = await updateSmartAlertApi(id, payload);
            if (!updated) return { success: false, error: 'Failed to update alert' };
            setSmartAlerts(prev => prev.map((alert) => alert.id === id ? { ...alert, ...updated } : alert));
            return { success: true };
        } catch (err) {
            return { success: false, error: err instanceof Error ? err.message : 'Failed to update alert' };
        }
    }, []);

    const handleEditAlert = useCallback((alert: SmartAlertItem) => {
        const criteria = alert.criteria;
        const channels = smartAlertBodyBaseSchema.shape.notificationChannels.safeParse(alert.notificationChannels);
        setEditingAlertId(alert.id);
        setSmartAlertForm({
            name: alert.name,
            keywords: alert.keywords,
            category: alert.category,
            brand: criteria?.brand,
            model: criteria?.model,
            minPrice: criteria?.minPrice,
            maxPrice: criteria?.maxPrice,
            condition: typeof criteria?.condition === "string" ? criteria.condition : undefined,
            state: typeof criteria?.state === "string" ? criteria.state : undefined,
            location: alert.location,
            locationId: alert.locationId || null,
            radiusKm: alert.radiusKm ?? 25,
            notificationChannels: channels.data ?? createInitialSmartAlertForm().notificationChannels,
        });
        setSmartAlertErrors(emptySmartAlertFieldErrors());
        setSmartAlertGlobalError(null);
    }, []);

    return {
        smartAlerts, setSmartAlerts, quota, savedSearches, setSavedSearches, isMutating, setIsMutating,
        loading, smartAlertForm, setSmartAlertForm, smartAlertErrors, setSmartAlertErrors,
        smartAlertGlobalError, setSmartAlertGlobalError, editingAlertId, setEditingAlertId,
        refreshQuota, resetAlertForm, updateSmartAlertForm, clearSmartAlertError,
        createSmartAlertApiCall, updateSmartAlertApiCall, handleEditAlert,
    };
}
