"use client";
import { useState, useEffect, useCallback } from "react";
import type { AdCampaignItem, MonetizationSystemState } from "@esparex/contracts";
import { getAdminCampaigns, createAdminCampaign, updateAdminCampaign, deleteAdminCampaign, getAdminMonetizationConfig, updateAdminMonetizationConfig } from "@/lib/api/monetization";

export function useMonetizationSettingsModel() {

  const [config, setConfig] = useState<MonetizationSystemState>({
    featureEnabled: true,
    publishingEnabled: true,
    providers: { googleAdsense: { publisherId: "", autoAdsEnabled: false } },
  });
  const [campaigns, setCampaigns] = useState<AdCampaignItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);

  const [editingCampaign, setEditingCampaign] = useState<Partial<AdCampaignItem>>({
    name: "",
    placementId: "listing_detail_sidebar_bottom",
    providerType: "google_adsense",
    priority: 1,
    status: "active",
    targeting: { device: "all", userType: "all", states: [], cities: [], categories: [] },
    providerConfig: { googleFormat: "auto", openInNewTab: true },
  });

  const loadData = useCallback(async () => {
    try {
      const [fetchedConfig, fetchedCampaigns] = await Promise.all([
        getAdminMonetizationConfig(),
        getAdminCampaigns(),
      ]);
      setConfig(fetchedConfig);
      setCampaigns(fetchedCampaigns);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load monetization data";
      setFeedback({ type: "error", text: msg });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      try {
        const [fetchedConfig, fetchedCampaigns] = await Promise.all([
          getAdminMonetizationConfig(),
          getAdminCampaigns(),
        ]);
        if (isMounted) {
          setConfig(fetchedConfig);
          setCampaigns(fetchedCampaigns);
        }
      } catch (err: unknown) {
        if (isMounted) {
          const msg = err instanceof Error ? err.message : "Failed to load monetization data";
          setFeedback({ type: "error", text: msg });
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

  const handleSaveConfig = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const updated = await updateAdminMonetizationConfig(config);
      setConfig(updated);
      setFeedback({ type: "success", text: "Monetization configuration saved successfully." });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save configuration";
      setFeedback({ type: "error", text: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCampaign = async () => {
    setSaving(true);
    try {
      if (editingCampaign.id) {
        await updateAdminCampaign(editingCampaign.id, editingCampaign);
      } else {
        await createAdminCampaign(editingCampaign);
      }
      setIsEditModalOpen(false);
      await loadData();
      setFeedback({ type: "success", text: "Campaign saved successfully." });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save campaign";
      setFeedback({ type: "error", text: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCampaign = async (id: string) => {
    if (!confirm("Are you sure you want to delete this campaign?")) return;
    try {
      await deleteAdminCampaign(id);
      await loadData();
      setFeedback({ type: "success", text: "Campaign deleted successfully." });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete campaign";
      setFeedback({ type: "error", text: msg });
    }
  };

    return {
        config, setConfig, campaigns, loading, saving, feedback, isEditModalOpen, setIsEditModalOpen,
        isPreviewModalOpen, setIsPreviewModalOpen, editingCampaign, setEditingCampaign,
        handleSaveConfig, handleSaveCampaign, handleDeleteCampaign,
    };
}
