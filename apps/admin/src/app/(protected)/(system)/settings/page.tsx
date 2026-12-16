"use client";
import { AlertCircle, CheckCircle2, ChevronLeft, RefreshCcw } from "@esparex/ui";
import Link from "next/link";
import { AdminPageShell } from "@/components/layout/AdminPageShell";
import { useSettingsTabs } from './UseSettingsTabs';
import { renderSettingsNavigation } from './RenderSettingsNavigation';

export default function SettingsPage() {
    const settingsTabsState = useSettingsTabs();
    const { config, loading, error, success, loadConfig, tabPanel } = settingsTabsState;

  return (
    <AdminPageShell
      title="Admin Settings"
      description="Runtime-backed platform configuration from the single SystemConfig document."
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/admin-users"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-body font-medium text-foreground-secondary hover:bg-muted/50 transition-colors"
          >
            <ChevronLeft size={14} /> Administration
          </Link>
          <button
            type="button"
            onClick={() => void loadConfig()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-body font-medium text-foreground-secondary hover:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-60 transition-colors cursor-pointer"
          >
            <RefreshCcw size={14} /> Refresh
          </button>
        </div>
      }
    >
    <div className="space-y-6">

      {(error || success) && (
        <div
          className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-body font-medium ${
            error
              ? "border-destructive/20 bg-destructive/10 text-destructive"
              : "border-success/20 bg-success/10 text-success-dark"
          }`}
        >
          {error ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          {error || success}
        </div>
      )}

      {loading && !config ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-body text-foreground-tertiary">Loading settings...</div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          {renderSettingsNavigation(settingsTabsState)}

          <main>{tabPanel}</main>
        </div>
      )}
    </div>
    </AdminPageShell>
  );
}
