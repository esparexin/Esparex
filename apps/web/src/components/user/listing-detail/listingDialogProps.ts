"use client";
import { type Ad } from "@/schemas/ad.schema";

export interface ListingDetailDialogsProps {
  ad: Ad;
  showReportDialog: boolean;
  setShowReportDialog: (value: boolean) => void;
  showBoostDialog: boolean;
  setShowBoostDialog: (value: boolean) => void;
  showSoldDialog: boolean;
  setShowSoldDialog: (value: boolean) => void;
  showDeleteDialog: boolean;
  setShowDeleteDialog: (value: boolean) => void;
  showAnalyticsDialog: boolean;
  setShowAnalyticsDialog: (value: boolean) => void;
  analyticsSummary: {
    total: number;
    unique: number;
    lastViewedAt?: string | null;
  } | null;
  isAnalyticsLoading: boolean;
  isDeleting: boolean;
  onDeleteConfirm: () => void | Promise<void>;
  onSoldConfirm: (platform: string) => Promise<boolean>;
  onListingUnavailable: () => void;
}
