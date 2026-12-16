"use client";
import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PlatformSettings } from "./components/PlatformSettings";
import { ListingSettings } from "./components/ListingSettings";
import { ModerationSettings } from "./components/ModerationSettings";
import { PaymentSettings } from "./components/PaymentSettings";
import { NotificationSettings } from "./components/NotificationSettings";
import { SecuritySettings } from "./components/SecuritySettings";
import { SearchSettings } from "./components/SearchSettings";
import { MonetizationSettings } from "./components/MonetizationSettings";
import { useSystemConfig } from "@/hooks/useSystemConfig";
import { type SettingsTab, isSettingsTab } from './settingsTabs';

export function useSettingsTabs() {

  const searchParams = useSearchParams();
  const router = useRouter();

  const {
      config,
      loading,
      saving,
      error,
      success,
      loadConfig,
      handleSaveSection
  } = useSystemConfig();

  const requestedTab = searchParams.get("tab");
  const activeTab: SettingsTab = isSettingsTab(requestedTab) ? requestedTab : "platform";

  useEffect(() => {
    void loadConfig();
  }, [loadConfig]);

  useEffect(() => {
    if (requestedTab !== activeTab) {
      router.replace(`/settings?tab=${activeTab}`, { scroll: false });
    }
  }, [activeTab, requestedTab, router]);

  const props = { config, saving, onSave: handleSaveSection };
  const tabPanel = (() => {
    if (!config) return null;
    switch (activeTab) {
      case "platform":
        return <PlatformSettings {...props} config={config} />;
      case "listing":
        return <ListingSettings {...props} config={config} />;
      case "moderation":
        return <ModerationSettings {...props} config={config} />;
      case "notifications":
        return <NotificationSettings {...props} config={config} />;
      case "payments":
        return <PaymentSettings {...props} config={config} />;
      case "security":
        return <SecuritySettings {...props} config={config} />;
      case "location":
        return <SearchSettings {...props} config={config} />;
      case "monetization":
        return <MonetizationSettings />;
      default:
        return null;
    }
  })();

    return { router, config, loading, error, success, loadConfig, activeTab, tabPanel };
}
