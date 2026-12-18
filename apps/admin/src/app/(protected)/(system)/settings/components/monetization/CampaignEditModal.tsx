"use client";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@esparex/ui";
import { renderCampaignContent } from './RenderCampaignContent';
import { renderCampaignTargeting } from './RenderCampaignTargeting';
import { renderCampaignSchedule } from './RenderCampaignSchedule';
import { type CampaignEditModalProps } from './campaignEditModalTypes';

export function CampaignEditModal(props: CampaignEditModalProps) {
    const { isOpen, campaign, onChange, onSave, onClose, saving } = props;

  return (
    <Dialog open={isOpen} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent className="w-full max-w-xl max-h-[90dvh] overflow-y-auto bg-card rounded-3xl p-6 shadow-xl flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <DialogTitle className="text-body font-bold text-foreground">
            {campaign.id ? "Edit Campaign" : "New In-Content Campaign"}
          </DialogTitle>
          <DialogDescription className="sr-only">Configure an in-content ad campaign placement and provider.</DialogDescription>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            aria-label="Close dialog"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <div>
            <label className="block text-caption font-semibold text-foreground-secondary mb-1">Campaign Name</label>
            <input
              type="text"
              value={campaign.name || ""}
              onChange={(e) => onChange({ ...campaign, name: e.target.value })}
              placeholder="e.g. Hyderabad Screen Repair Sponsor"
              className="w-full h-9 px-3 rounded-xl border border-border bg-card text-body-lg md:text-body text-foreground"
            />
          </div>

          {renderCampaignContent(props)}

          {renderCampaignTargeting(props)}

          {/* Provider Config Fields */}
          {campaign.providerType === "google_adsense" ? (
            <div>
              <label className="block text-caption font-semibold text-foreground-secondary mb-1">Google AdSense Slot ID</label>
              <input
                type="text"
                value={campaign.providerConfig?.googleSlotId || ""}
                onChange={(e) =>
                  onChange({
                    ...campaign,
                    providerConfig: { ...campaign.providerConfig, googleSlotId: e.target.value },
                  })
                }
                placeholder="Google AdSense slot ID"
                className="w-full h-9 px-3 rounded-xl border border-border bg-card text-body-lg md:text-body text-foreground"
              />
            </div>
          ) : (
            renderCampaignSchedule(props)
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-caption font-semibold text-foreground-secondary hover:bg-muted cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void onSave()}
            disabled={saving}
            className="px-4 py-2 rounded-xl text-caption font-bold bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm disabled:opacity-50 cursor-pointer"
          >
            {saving ? "Saving..." : "Save Campaign"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
