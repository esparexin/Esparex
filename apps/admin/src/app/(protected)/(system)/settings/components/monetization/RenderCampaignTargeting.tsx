"use client";
import type { AdCampaignStatus, AdFallbackStrategy } from "@esparex/contracts";
import { type CampaignEditModalProps } from './campaignEditModalTypes';

export function renderCampaignTargeting(props: CampaignEditModalProps) {
    const { campaign, onChange } = props;
    return (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-caption font-semibold text-foreground-secondary mb-1">Priority Rank (1 = Highest)</label>
            <input
              type="number"
              min="1"
              value={campaign.priority || 1}
              onChange={(e) => onChange({ ...campaign, priority: Number(e.target.value) })}
              className="w-full h-9 px-3 rounded-xl border border-border bg-card text-body-lg md:text-body text-foreground"
            />
          </div>

          <div>
            <label className="block text-caption font-semibold text-foreground-secondary mb-1">Status</label>
            <select
              value={campaign.status}
              onChange={(e) => onChange({ ...campaign, status: e.target.value as AdCampaignStatus })}
              className="w-full h-9 px-2 rounded-xl border border-border bg-card text-body-lg md:text-body text-foreground"
            >
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="draft">Draft</option>
            </select>
          </div>
          <div>
            <label className="block text-caption font-semibold text-foreground-secondary mb-1">Fallback Strategy</label>
            <select
              value={campaign.fallbackStrategy || "collapse"}
              onChange={(e) => onChange({ ...campaign, fallbackStrategy: e.target.value as AdFallbackStrategy })}
              className="w-full h-9 px-2 rounded-xl border border-border bg-card text-body-lg md:text-body text-foreground"
            >
              <option value="collapse">Collapse Slot (Zero Whitespace)</option>
              <option value="house_ad">Internal House Promo</option>
            </select>
          </div>
        </div>
    );
}
