"use client";
import type { AdCampaignItem } from "@esparex/contracts";

export interface CampaignEditModalProps {
  isOpen: boolean;
  campaign: Partial<AdCampaignItem>;
  onChange: (updated: Partial<AdCampaignItem>) => void;
  onSave: () => Promise<void>;
  onClose: () => void;
  saving: boolean;
}
