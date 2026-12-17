"use client";
import { useSettingsTabs } from './UseSettingsTabs';
import { SETTINGS_TABS } from './settingsTabs';

export function renderSettingsNavigation(settingsTabsState: ReturnType<typeof useSettingsTabs>) {
    const { router, activeTab } = settingsTabsState;
    return (
        <aside className="rounded-xl border border-border bg-card p-3 shadow-sm h-fit">
          <div className="rounded-lg border border-border bg-muted/50 px-3 py-3 text-tiny leading-relaxed text-foreground-secondary mb-4">
            Runtime sections match the live system contract. Experimental flags are excluded.
          </div>
          <nav className="space-y-1">
            {SETTINGS_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => router.replace(`/settings?tab=${tab.key}`, { scroll: false })}
                  className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-body font-medium transition cursor-pointer ${
                    isActive ? "bg-foreground text-background font-semibold" : "text-foreground-secondary hover:bg-muted"
                  }`}
                >
                  <Icon size={15} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>
    );
}
