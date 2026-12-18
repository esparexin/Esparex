import React from "react";
import { Package, Wrench, CircuitBoard, MapPin } from "@esparex/ui";
import type { UserListing } from "@/lib/api/user/listings";
import { resolveListingLocationLabel } from "@/lib/listings/listingPresentation";

export type ListingSubTab = "ads" | "services" | "spare-parts";

export const SUB_TABS: { value: ListingSubTab; label: string; icon: React.ReactNode; color: string }[] = [
  { value: "ads", label: "Ads", icon: <Package className="h-4 w-4" />, color: "blue" },
  { value: "services", label: "Services", icon: <Wrench className="h-4 w-4" />, color: "violet" },
  { value: "spare-parts", label: "Spare Parts", icon: <CircuitBoard className="h-4 w-4" />, color: "teal" },
];

export const buildLocationMetaBadge = (location: unknown) => {
  const locationLabel = resolveListingLocationLabel(location, "brief");
  return locationLabel
    ? { label: locationLabel, icon: <MapPin className="h-3 w-3" /> }
    : null;
};

export const buildTag = (label: string | null, className?: string) => (
  label ? { label, className } : null
);

export interface ListingActionHandlers {
  onDelete: (listing: UserListing) => void;
  onDeactivate: (listing: UserListing) => void;
  onActivate: (listing: UserListing) => void;
  onMarkSoldAd?: (listing: UserListing) => void;
  onMarkSoldSpare?: (listing: UserListing) => void;
  onRepostAd?: (id: string) => void;
  onRepostService?: (id: string) => void;
  onRepostSpare?: (id: string) => void;
  onBoost?: (listing: UserListing) => void;
}
