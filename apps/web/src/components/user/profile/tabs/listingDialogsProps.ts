import type { UserListing } from "@/lib/api/user/listings";
import { type SoldReason } from "@/components/user/shared/MarkAsSoldDialog";

export interface MyListingsDialogsProps {
  pending: boolean;
  // Delete
  adToDelete: UserListing | null;
  isDeleteAdOpen: boolean;
  setIsDeleteAdOpen: (open: boolean) => void;
  confirmDeleteAd: () => Promise<void>;

  // Deactivate
  adToDeactivate: UserListing | null;
  isDeactivateOpen: boolean;
  setIsDeactivateOpen: (open: boolean) => void;
  confirmDeactivate: () => Promise<void>;

  // Activate
  adToActivate: UserListing | null;
  isActivateOpen: boolean;
  setIsActivateOpen: (open: boolean) => void;
  confirmActivate: () => Promise<void>;

  // Mark Ad Sold
  isSoldOpen: boolean;
  setIsSoldOpen: (open: boolean) => void;
  soldReason: SoldReason | null;
  setSoldReason: (reason: SoldReason | null) => void;
  isSelling: boolean;
  confirmSold: () => Promise<void>;

  // Mark Spare Sold
  isSparesSoldOpen: boolean;
  setIsSparesSoldOpen: (open: boolean) => void;
  sparesSoldReason: SoldReason | null;
  setSparesSoldReason: (reason: SoldReason | null) => void;
  isSpareSelling: boolean;
  confirmSoldSpare: () => Promise<void>;

  // Boost
  boostAd: UserListing | null;
  isBoostOpen: boolean;
  setIsBoostOpen: (open: boolean) => void;
  onBoostPlanPurchased: () => void;
}
