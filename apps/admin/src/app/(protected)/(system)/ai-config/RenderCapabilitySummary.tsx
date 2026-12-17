"use client";
import { Cpu, ShieldCheck, Key, Grid } from "@esparex/ui";
import { useProviderSettings } from './useProviderSettings';

export function renderCapabilitySummary(providerSettingsState: ReturnType<typeof useProviderSettings>) {
    const { activeDefaultModel, activeProviderName, fallbackDisplay } = providerSettingsState;
    return (
        <Grid cols={3} gap="sm">
            <div className="rounded-2xl border border-border bg-card p-4 shadow-sm flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-success/10 text-success-dark border border-success/20 shrink-0">
                    <ShieldCheck size={22} />
                </div>
                <div>
                    <p className="text-tiny font-bold uppercase tracking-wider text-foreground-subtle">Encrypted Storage</p>
                    <p className="text-body font-bold text-foreground">AES-256-GCM At Rest</p>
                </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 shadow-sm flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                    <Cpu size={22} />
                </div>
                <div>
                    <p className="text-tiny font-bold uppercase tracking-wider text-foreground-subtle">Active Default Provider</p>
                    <p className="text-body font-bold text-foreground font-mono">{activeProviderName} ({activeDefaultModel})</p>
                </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 shadow-sm flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                    <Key size={22} />
                </div>
                <div>
                    <p className="text-tiny font-bold uppercase tracking-wider text-foreground-subtle">Fallback Provider</p>
                    <p className="text-body font-bold text-foreground font-mono">{fallbackDisplay}</p>
                </div>
            </div>
        </Grid>
    );
}
