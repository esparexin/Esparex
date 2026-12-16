"use client";

export interface ListingItemActionsProps {
  status: string;
  title: string;
  detailHref?: string;
  editHref: string;
  showStatusBadge?: boolean;
  showEdit: boolean;
  showDeactivate: boolean;
  showActivate: boolean;
  showMarkSold: boolean;
  showRenew: boolean;
  showBoost: boolean;
  showDelete: boolean;
  hasOverflowItems: boolean;
  isSpotlight: boolean;
  isActive: boolean;
  onDelete: () => void;
  onRenew?: () => void;
  onDeactivate?: () => void;
  onActivate?: () => void;
  onMarkSold?: () => void;
  onBoost?: () => void;
}
