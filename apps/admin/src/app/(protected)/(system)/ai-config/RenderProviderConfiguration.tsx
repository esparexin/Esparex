"use client";
import { Key, CheckCircle, ChevronDown, ChevronUp, Stack, Grid } from "@esparex/ui";
import { PROVIDER_MODELS, type ProviderConfig } from "@/components/system/ai/AICapabilityRoutingTable";
import { useAiConfiguration } from './useAiConfiguration';

export function renderProviderConfiguration(aiConfigurationState: ReturnType<typeof useAiConfiguration>) {
    const {
        providers, expandedProvider, setExpandedProvider, geminiKeyInput, setGeminiKeyInput,
        openAiKeyInput, setOpenAiKeyInput, claudeKeyInput, setClaudeKeyInput, deepseekKeyInput,
        setDeepseekKeyInput, handleProviderChange,
    } = aiConfigurationState;
    return (
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <Key className="text-foreground-secondary" size={20} />
                    <div>
                        <h3 className="text-body font-bold text-foreground">AI Provider Accounts & API Keys</h3>
                        <p className="text-caption text-foreground-subtle">Configure provider state, default models, and encrypted API credentials</p>
                    </div>
                </div>
            </div>

            <Stack direction="col" gap="sm">
                {[
                    { id: "gemini", name: "Google Gemini", input: geminiKeyInput, setInput: setGeminiKeyInput, models: PROVIDER_MODELS.gemini, defaultM: "gemini-2.0-flash" },
                    { id: "openai", name: "OpenAI", input: openAiKeyInput, setInput: setOpenAiKeyInput, models: PROVIDER_MODELS.openai, defaultM: "gpt-4o-mini" },
                    { id: "claude", name: "Anthropic Claude", input: claudeKeyInput, setInput: setClaudeKeyInput, models: PROVIDER_MODELS.claude, defaultM: "claude-3-5-haiku-20241022" },
                    { id: "deepseek", name: "DeepSeek AI", input: deepseekKeyInput, setInput: setDeepseekKeyInput, models: PROVIDER_MODELS.deepseek, defaultM: "deepseek-chat" },
                ].map((prov) => {
                    const isExpanded = expandedProvider === prov.id;
                    const provData: ProviderConfig = providers[prov.id] || { enabled: prov.id === "gemini" };

                    return (
                        <div
                            key={prov.id}
                            className="rounded-xl border border-border bg-muted/30 overflow-hidden transition-all shadow-sm"
                        >
                            {/* Accordion Header */}
                            <div
                                onClick={() => setExpandedProvider(isExpanded ? null : prov.id)}
                                className="flex items-center justify-between p-4 bg-card hover:bg-muted/50 cursor-pointer transition-colors select-none"
                            >
                                <div className="flex items-center gap-3">
                                    <span className="font-bold text-body text-foreground">{prov.name}</span>
                                    {provData.hasKey && (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-0.5 text-tiny font-bold text-success-dark border border-success/20">
                                            <CheckCircle size={10} /> Key Configured
                                        </span>
                                    )}
                                </div>

                                <div className="flex items-center gap-4">
                                    <label
                                        onClick={(e) => e.stopPropagation()}
                                        className="flex items-center gap-1.5 text-caption font-bold text-foreground-secondary cursor-pointer"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={provData.enabled ?? (prov.id === "gemini")}
                                            onChange={(e) => handleProviderChange(prov.id, "enabled", e.target.checked)}
                                            className="rounded border-border text-primary focus:ring-primary"
                                        />
                                        Enabled
                                    </label>

                                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-muted text-foreground-secondary">
                                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                    </div>
                                </div>
                            </div>

                            {/* Accordion Collapsible Content Body */}
                            {isExpanded && (
                                <Stack direction="col" gap="md" className="p-4 border-t border-border bg-muted/40">
                                    <Grid cols={2} gap="sm">
                                        <div>
                                            <label className="block text-tiny font-bold uppercase tracking-wider text-foreground-secondary mb-1">
                                                API Key (Masked: {provData.apiKeyMasked || "••••••••"})
                                            </label>
                                            <input
                                                type="password"
                                                placeholder="Enter new key to override..."
                                                value={prov.input}
                                                onChange={(e) => prov.setInput(e.target.value)}
                                                className="w-full rounded-lg border border-border px-3 py-1.5 text-caption font-mono bg-card focus:border-primary focus:outline-none"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-tiny font-bold uppercase tracking-wider text-foreground-secondary mb-1">Default Model</label>
                                            <select
                                                value={provData.defaultModel || prov.defaultM}
                                                onChange={(e) => handleProviderChange(prov.id, "defaultModel", e.target.value)}
                                                className="w-full rounded-lg border border-border px-3 py-1.5 text-caption font-mono bg-card focus:border-primary focus:outline-none"
                                            >
                                                {prov.models.map((m) => (
                                                    <option key={m.value} value={m.value}>
                                                        {m.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </Grid>
                                </Stack>
                            )}
                        </div>
                    );
                })}
            </Stack>
        </div>
    );
}
