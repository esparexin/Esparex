"use client";
import { adminFetch } from "@/lib/api/adminClient";
import { ADMIN_ROUTES } from "@/lib/api/routes";
import { showAdminPopup } from "@/lib/popup/popupEvents";
import { useAiConfiguration } from './useAiConfiguration';

export function useProviderSettings(aiConfigurationState: ReturnType<typeof useAiConfiguration>) {
    const {
        capabilities, providers, geminiKeyInput, setGeminiKeyInput, openAiKeyInput, setOpenAiKeyInput,
        claudeKeyInput, setClaudeKeyInput, deepseekKeyInput, setDeepseekKeyInput, setSaving,
        fetchConfig,
    } = aiConfigurationState;

    const handleSave = async () => {
        setSaving(true);
        try {
            const payload = {
                capabilities,
                providers: {
                    gemini: {
                        enabled: providers.gemini?.enabled,
                        defaultModel: providers.gemini?.defaultModel,
                        ...(geminiKeyInput.trim() ? { apiKey: geminiKeyInput.trim() } : {}),
                    },
                    openai: {
                        enabled: providers.openai?.enabled,
                        defaultModel: providers.openai?.defaultModel,
                        ...(openAiKeyInput.trim() ? { apiKey: openAiKeyInput.trim() } : {}),
                    },
                    claude: {
                        enabled: providers.claude?.enabled,
                        defaultModel: providers.claude?.defaultModel,
                        ...(claudeKeyInput.trim() ? { apiKey: claudeKeyInput.trim() } : {}),
                    },
                    deepseek: {
                        enabled: providers.deepseek?.enabled,
                        defaultModel: providers.deepseek?.defaultModel,
                        ...(deepseekKeyInput.trim() ? { apiKey: deepseekKeyInput.trim() } : {}),
                    },
                },
            };

            await adminFetch(ADMIN_ROUTES.SYSTEM_AI_CONFIG, {
                method: "PATCH",
                body: payload,
            });

            showAdminPopup({ type: "success", title: "Saved", message: "AI Configuration and routing rules saved" });
            setGeminiKeyInput("");
            setOpenAiKeyInput("");
            setClaudeKeyInput("");
            setDeepseekKeyInput("");
            fetchConfig();
        } catch (err: unknown) {
            showAdminPopup({ type: "error", title: "Error", message: err instanceof Error ? err.message : "Failed to save AI configuration" });
        } finally {
            setSaving(false);
        }
    };

    const activeDefaultProvider = capabilities.post_ad_title?.provider || "gemini";
    const activeDefaultModel = capabilities.post_ad_title?.model || "gemini-2.0-flash";
    const activeProviderName = activeDefaultProvider === "gemini" ? "Google Gemini" : activeDefaultProvider === "openai" ? "OpenAI" : activeDefaultProvider === "claude" ? "Anthropic Claude" : "DeepSeek AI";

    const enabledFallbacks = Object.entries(providers)
        .filter(([k, v]) => v.enabled && k !== activeDefaultProvider)
        .map(([k, v]) => ({
            name: k === "gemini" ? "Google Gemini" : k === "openai" ? "OpenAI" : k === "claude" ? "Anthropic Claude" : "DeepSeek AI",
            model: v.defaultModel || (k === "openai" ? "gpt-4o-mini" : k === "claude" ? "claude-3-5-haiku" : "gemini-2.0-flash")
        }));
    const fallbackDisplay = enabledFallbacks[0] ? `${enabledFallbacks[0].name} (${enabledFallbacks[0].model})` : "Automatic Failover Chain";

    return { handleSave, activeDefaultModel, activeProviderName, fallbackDisplay };
}
