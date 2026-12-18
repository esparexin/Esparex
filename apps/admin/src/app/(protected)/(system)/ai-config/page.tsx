"use client";
import { Save, Stack } from "@esparex/ui";
import { AdminPageShell } from "@/components/layout/AdminPageShell";
import { AICapabilityRoutingTable } from "@/components/system/ai/AICapabilityRoutingTable";
import { AITestingConsole } from "@/components/system/ai/AITestingConsole";
import { useAiConfiguration } from './useAiConfiguration';
import { useProviderSettings } from './useProviderSettings';
import { renderCapabilitySummary } from './RenderCapabilitySummary';
import { renderProviderConfiguration } from './RenderProviderConfiguration';

export default function AIConfigPage() {
    const aiConfigurationState = useAiConfiguration();
    const providerSettingsState = useProviderSettings(aiConfigurationState);
    const { capabilities, loading, saving, handleCapabilityChange } = aiConfigurationState;
    const { handleSave } = providerSettingsState;

    if (loading) {
        return (
            <AdminPageShell
                title="AI Capability & Multi-Provider Settings"
                description="Manage AI providers, capability routing rules, API key encryption, and run live latency benchmarks."
                showGlobalSearch={false}
            >
                <div className="flex items-center justify-center p-12">
                    <span className="text-foreground-secondary text-body font-medium">Loading AI configuration...</span>
                </div>
            </AdminPageShell>
        );
    }

    return (
        <AdminPageShell
            title="AI Capability & Multi-Provider Settings"
            description="Manage AI providers, capability routing rules, API key encryption, and run live latency benchmarks."
            showGlobalSearch={false}
            actions={
                <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-body font-bold text-primary-foreground shadow-lg hover:bg-primary/90 disabled:opacity-50 transition-all active:scale-95 cursor-pointer"
                >
                    <Save size={18} /> {saving ? "Saving..." : "Save AI Settings"}
                </button>
            }
        >
            <Stack direction="col" gap="lg">
                {/* KPI Header Grid */}
                {renderCapabilitySummary(providerSettingsState)}

                {/* Provider API Keys & Settings Accordion */}
                {renderProviderConfiguration(aiConfigurationState)}

                {/* Capability Routing Table */}
                <AICapabilityRoutingTable
                    capabilities={capabilities}
                    onChange={handleCapabilityChange}
                />

                {/* AI Testing Console Sandbox */}
                <AITestingConsole />
            </Stack>
        </AdminPageShell>
    );
}
