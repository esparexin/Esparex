"use client";
import type { InContentPlacementId, AdProviderType } from "@esparex/contracts";
import { PLACEMENT_LABELS } from "./CampaignListTable";
import { type CampaignEditModalProps } from './campaignEditModalTypes';

export function renderCampaignContent(props: CampaignEditModalProps) {
    const { campaign, onChange } = props;
    return (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-caption font-semibold text-foreground-secondary mb-1">Placement Slot</label>
            <select
              value={campaign.placementId}
              onChange={(e) =>
                onChange({ ...campaign, placementId: e.target.value as InContentPlacementId })
              }
              className="w-full h-9 px-2 rounded-xl border border-border bg-card text-body-lg md:text-body text-foreground"
            >
              {Object.entries(PLACEMENT_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-caption font-semibold text-foreground-secondary mb-1">Provider Type</label>
            <select
              value={campaign.providerType}
              onChange={(e) =>
                onChange({ ...campaign, providerType: e.target.value as AdProviderType })
              }
              className="w-full h-9 px-2 rounded-xl border border-border bg-card text-body-lg md:text-body text-foreground"
            >
              <option value="google_adsense">Google AdSense</option>
              <option value="custom_banner">Custom Sponsor Banner</option>
              <option value="house_ad">Internal House Promotion</option>
            </select>
          </div>
        </div>
    );
}
