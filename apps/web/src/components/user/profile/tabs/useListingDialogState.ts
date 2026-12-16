"use client";
import { useState } from "react";
import type { UserListing } from "@/lib/api/user/listings";
import type { SoldReason } from "@/components/user/shared/MarkAsSoldDialog";
import type { ListingSubTab } from "./MyListingsConfig";

interface UseMyListingsModalsParams {
  subTab: ListingSubTab;
  handleDeleteAd: (id: string) => Promise<unknown>;
  handleDeleteService: (id: string) => Promise<unknown>;
  handleDeleteSpare: (id: string) => Promise<unknown>;
  handleDeactivateAd: (id: string) => Promise<unknown>;
  handleDeactivateService: (id: string) => Promise<unknown>;
  handleDeactivateSpare: (id: string) => Promise<unknown>;
  handleActivateAd: (id: string) => Promise<unknown>;
  handleActivateService: (id: string) => Promise<unknown>;
  handleActivateSpare: (id: string) => Promise<unknown>;
  handleMarkAdSold: (id: string, reason: SoldReason) => Promise<unknown>;
  handleMarkSpareSold: (id: string, reason: SoldReason) => Promise<unknown>;
  handleRepostAd: (id: string) => void;
  handleRepostService: (id: string) => void;
  handleRepostSpare: (id: string) => void;
  fetchMyAds: () => void | Promise<unknown>;
}

export function useListingDialogState({
  subTab,
  handleDeleteAd,
  handleDeleteService,
  handleDeleteSpare,
  handleDeactivateAd,
  handleDeactivateService,
  handleDeactivateSpare,
  handleActivateAd,
  handleActivateService,
  handleActivateSpare,
  handleMarkAdSold,
  handleMarkSpareSold,
  handleRepostAd,
  handleRepostService,
  handleRepostSpare,
  fetchMyAds,
}: UseMyListingsModalsParams) {

  const [adToDelete, setAdToDelete] = useState<UserListing | null>(null);
  const [isDeleteAdOpen, setIsDeleteAdOpen] = useState(false);
  const [adToDeactivate, setAdToDeactivate] = useState<UserListing | null>(null);
  const [isDeactivateOpen, setIsDeactivateOpen] = useState(false);
  const [adToActivate, setAdToActivate] = useState<UserListing | null>(null);
  const [isActivateOpen, setIsActivateOpen] = useState(false);

  const [adToSell, setAdToSell] = useState<UserListing | null>(null);
  const [isSoldOpen, setIsSoldOpen] = useState(false);
  const [soldReason, setSoldReason] = useState<SoldReason | null>(null);
  const [isSelling, setIsSelling] = useState(false);

  const [spareToSell, setSpareToSell] = useState<UserListing | null>(null);
  const [isSparesSoldOpen, setIsSparesSoldOpen] = useState(false);
  const [sparesSoldReason, setSparesSoldReason] = useState<SoldReason | null>(null);
  const [isSpareSelling, setIsSpareSelling] = useState(false);

  const [boostAd, setBoostAd] = useState<UserListing | null>(null);
  const [isBoostOpen, setIsBoostOpen] = useState(false);

    return {
        subTab, handleDeleteAd, handleDeleteService, handleDeleteSpare, handleDeactivateAd,
        handleDeactivateService, handleDeactivateSpare, handleActivateAd, handleActivateService,
        handleActivateSpare, handleMarkAdSold, handleMarkSpareSold, handleRepostAd, handleRepostService,
        handleRepostSpare, fetchMyAds, adToDelete, setAdToDelete, isDeleteAdOpen, setIsDeleteAdOpen,
        adToDeactivate, setAdToDeactivate, isDeactivateOpen, setIsDeactivateOpen, adToActivate,
        setAdToActivate, isActivateOpen, setIsActivateOpen, adToSell, setAdToSell, isSoldOpen,
        setIsSoldOpen, soldReason, setSoldReason, isSelling, setIsSelling, spareToSell, setSpareToSell,
        isSparesSoldOpen, setIsSparesSoldOpen, sparesSoldReason, setSparesSoldReason, isSpareSelling,
        setIsSpareSelling, boostAd, setBoostAd, isBoostOpen, setIsBoostOpen,
    };
}
