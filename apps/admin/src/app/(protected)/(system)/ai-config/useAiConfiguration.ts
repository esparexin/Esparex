"use client";
import { useEffect, useState, useCallback } from "react";
import { type CapabilityConfig, type ProviderConfig, type AiConfigData } from "@/components/system/ai/AICapabilityRoutingTable";
import { adminFetch } from "@/lib/api/adminClient";
import { ADMIN_ROUTES } from "@/lib/api/routes";
import { showAdminPopup } from "@/lib/popup/popupEvents";

export function useAiConfiguration() {

    const [capabilities, setCapabilities] = useState<Record<string, CapabilityConfig>>({});
    const [providers, setProviders] = useState<Record<string, ProviderConfig>>({});
    const [expandedProvider, setExpandedProvider] = useState<string | null>("gemini");
    const [geminiKeyInput, setGeminiKeyInput] = useState("");
    const [openAiKeyInput, setOpenAiKeyInput] = useState("");
    const [claudeKeyInput, setClaudeKeyInput] = useState("");
    const [deepseekKeyInput, setDeepseekKeyInput] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const fetchConfig = useCallback(async () => {
        try {
            const response = await adminFetch<AiConfigData>(ADMIN_ROUTES.SYSTEM_AI_CONFIG);
            if (response?.data) {
                setCapabilities(response.data.capabilities || {});
                setProviders(response.data.providers || {});
            }
        } catch (err: unknown) {
            showAdminPopup({ type: "error", title: "Error", message: err instanceof Error ? err.message : "Failed to load AI configuration" });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let isMounted = true;

        async function load() {
            try {
                const response = await adminFetch<AiConfigData>(ADMIN_ROUTES.SYSTEM_AI_CONFIG);
                if (isMounted && response?.data) {
                    setCapabilities(response.data.capabilities || {});
                    setProviders(response.data.providers || {});
                }
            } catch (err: unknown) {
                if (isMounted) {
                    showAdminPopup({ type: "error", title: "Error", message: err instanceof Error ? err.message : "Failed to load AI configuration" });
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        }

        void load();

        return () => {
            isMounted = false;
        };
    }, []);

    const handleCapabilityChange = (key: string, field: keyof CapabilityConfig, value: string | number) => {
        setCapabilities((prev) => {
            const current: CapabilityConfig = prev[key] || {
                provider: "gemini",
                model: "gemini-2.0-flash",
                temperature: 0.7,
                maxTokens: 200,
            };
            return {
                ...prev,
                [key]: {
                    ...current,
                    [field]: value,
                },
            };
        });
    };

    const handleProviderChange = (
        providerKey: string,
        field: keyof ProviderConfig,
        value: boolean | string
    ) => {
        setProviders((prev) => ({
            ...prev,
            [providerKey]: {
                ...prev[providerKey],
                enabled: prev[providerKey]?.enabled ?? false,
                [field]: value,
            },
        }));
    };

    return {
        capabilities, providers, expandedProvider, setExpandedProvider, geminiKeyInput,
        setGeminiKeyInput, openAiKeyInput, setOpenAiKeyInput, claudeKeyInput, setClaudeKeyInput,
        deepseekKeyInput, setDeepseekKeyInput, loading, saving, setSaving, fetchConfig,
        handleCapabilityChange, handleProviderChange,
    };
}
