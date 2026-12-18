"use client";
import { type MetaBadge, type Tag } from "./listing-item/ListingItemMeta";

interface ListingItemProps {
  title: string;
  status: string;
  listingType?: string;
  thumbnail?: string;
  priceLabel: string;
  priceClassName?: string;
  badgeColor?: "blue" | "violet" | "teal";
  rejectionReason?: string;
  createdAt?: string | Date;
  expiresAt?: string | Date;
  views?: number | { total: number; unique?: number; favorites?: number; lastViewedAt?: string };
  likes?: number;
  editHref: string;
  detailHref?: string;
  onDelete: () => void;
  onRenew?: () => void;
  onDeactivate?: () => void;
  onActivate?: () => void;
  onMarkSold?: () => void;
  onBoost?: () => void;
  isSpotlight?: boolean;
  isBoosted?: boolean;
  metaBadges?: MetaBadge[];
  tags?: Tag[];
  priority?: boolean;
  /** When false the status badge is hidden (use on tabs where every item shares the same status). */
  showStatusBadge?: boolean;
  className?: string;
}

type ListingViews = {
  total?: number;
  favorites?: number;
  unique?: number;
  lastViewedAt?: string;
};

export function prepareListingItemView({
  title,
  status,
  listingType = "ad",
  thumbnail,
  priceLabel,
  priceClassName,
  rejectionReason,
  createdAt,
  expiresAt,
  views,
  likes: _likes,
  editHref,
  detailHref,
  onDelete,
  onRenew,
  onDeactivate,
  onActivate,
  onMarkSold,
  onBoost,
  isSpotlight = false,
  isBoosted: _isBoosted = false,
  metaBadges = [],
  tags = [],
  priority = false,
  showStatusBadge = true,
  className,
}: ListingItemProps) {

  const isAd = listingType.toLowerCase() === "ad";

  // Status flags
  const isActive = status === "live" || status === "active";
  const isDeactivated = status === "deactivated";
  const isPending = status === "pending" || status === "held_for_review";
  const isExpired = status === "expired" || status === "rejected";
  const isSold = status === "sold";

  // Action visibility
  const showEdit = isActive || isDeactivated || isPending;
  const showDeactivate = isActive && Boolean(onDeactivate);
  const showActivate = isDeactivated && Boolean(onActivate);
  const showMarkSold = isAd && (isActive || isExpired) && Boolean(onMarkSold);
  const showRenew = !isAd && (isExpired || isSold) && Boolean(onRenew);
  const showBoost = !isSpotlight && isActive && Boolean(onBoost);
  const showDelete = !isActive;

  const hasOverflowItems =
    showMarkSold || showDeactivate || showActivate || showRenew || showBoost || showDelete;

  // View count
  const viewMetrics: ListingViews | null =
    views && typeof views === "object" ? (views as ListingViews) : null;
  const totalViews = typeof views === "number" ? views : (viewMetrics?.total ?? 0);

  const showExpiry = isActive && Boolean(expiresAt);
  const showCreated = !isActive && Boolean(createdAt);

    return {
        title, status, thumbnail, priceLabel, priceClassName, rejectionReason, createdAt, expiresAt,
        editHref, detailHref, onDelete, onRenew, onDeactivate, onActivate, onMarkSold, onBoost,
        isSpotlight, metaBadges, tags, priority, showStatusBadge, className, isActive, showEdit,
        showDeactivate, showActivate, showMarkSold, showRenew, showBoost, showDelete, hasOverflowItems,
        totalViews, showExpiry, showCreated,
    };
}
