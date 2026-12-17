"use client";
import { CheckCircle2, AlertCircle } from "@esparex/ui";
import { GlobalGovernanceCard } from "./monetization/GlobalGovernanceCard";
import { CampaignListTable } from "./monetization/CampaignListTable";
import { CampaignEditModal } from "./monetization/CampaignEditModal";
import { AdPreviewSimulatorModal } from "./monetization/AdPreviewSimulatorModal";
import { useMonetizationSettingsModel } from './useMonetizationSettingsModel';

export function MonetizationSettings() {
    const monetizationSettingsModelState = useMonetizationSettingsModel();
    const {
        config, setConfig, campaigns, loading, saving, feedback, isEditModalOpen, setIsEditModalOpen,
        isPreviewModalOpen, setIsPreviewModalOpen, editingCampaign, setEditingCampaign,
        handleSaveConfig, handleSaveCampaign, handleDeleteCampaign,
    } = monetizationSettingsModelState;

  if (loading) {
    return <div className="p-8 text-center text-body text-foreground-subtle">Loading monetization engine...</div>;
  }

  return (
    <div className="flex flex-col gap-8">
      {feedback && (
        <div
          className={`flex items-center gap-2 p-3.5 rounded-xl border text-caption font-semibold ${
            feedback.type === "success"
              ? "bg-success/10 border-success/20 text-success-dark"
              : "bg-destructive/10 border-destructive/20 text-destructive"
          }`}
        >
          {feedback.type === "success" ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          <span>{feedback.text}</span>
        </div>
      )}

      <GlobalGovernanceCard
        config={config}
        onChange={setConfig}
        onSave={handleSaveConfig}
        saving={saving}
      />

      <CampaignListTable
        campaigns={campaigns}
        onNew={() => {
          setEditingCampaign({
            name: "",
            placementId: "listing_detail_sidebar_bottom",
            providerType: "google_adsense",
            priority: 1,
            status: "active",
            targeting: { device: "all", userType: "all", states: [], cities: [], categories: [] },
            providerConfig: { googleFormat: "auto", openInNewTab: true },
          });
          setIsEditModalOpen(true);
        }}
        onEdit={(camp) => {
          setEditingCampaign(camp);
          setIsEditModalOpen(true);
        }}
        onDelete={handleDeleteCampaign}
        onOpenPreview={() => setIsPreviewModalOpen(true)}
      />

      <CampaignEditModal
        isOpen={isEditModalOpen}
        campaign={editingCampaign}
        onChange={setEditingCampaign}
        onSave={handleSaveCampaign}
        onClose={() => setIsEditModalOpen(false)}
        saving={saving}
      />

      <AdPreviewSimulatorModal
        isOpen={isPreviewModalOpen}
        onClose={() => setIsPreviewModalOpen(false)}
        publishingEnabled={config.publishingEnabled}
      />
    </div>
  );
}
