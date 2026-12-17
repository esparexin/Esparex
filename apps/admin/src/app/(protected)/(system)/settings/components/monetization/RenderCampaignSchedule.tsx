"use client";
import { type CampaignEditModalProps } from './campaignEditModalTypes';

export function renderCampaignSchedule(props: CampaignEditModalProps) {
    const { campaign, onChange } = props;
    return (
        <div className="flex flex-col gap-2 border-t border-border pt-2">
          <div>
            <label className="block text-caption font-semibold text-foreground-secondary mb-1">Banner Image URL</label>
            <input
              type="text"
              value={campaign.providerConfig?.bannerImageUrl || ""}
              onChange={(e) =>
                onChange({
                  ...campaign,
                  providerConfig: { ...campaign.providerConfig, bannerImageUrl: e.target.value },
                })
              }
              placeholder="https://example.com/banner.png"
              className="w-full h-9 px-3 rounded-xl border border-border bg-card text-body-lg md:text-body text-foreground"
            />
          </div>
          <div>
            <label className="block text-caption font-semibold text-foreground-secondary mb-1">Target Destination URL</label>
            <input
              type="text"
              value={campaign.providerConfig?.bannerTargetUrl || ""}
              onChange={(e) =>
                onChange({
                  ...campaign,
                  providerConfig: { ...campaign.providerConfig, bannerTargetUrl: e.target.value },
                })
              }
              placeholder="https://advertiser.example.com"
              className="w-full h-9 px-3 rounded-xl border border-border bg-card text-body-lg md:text-body text-foreground"
            />
          </div>
        </div>
    );
}
