"use client";
import { useState } from "react";
import type { UserListing } from "@/lib/api/user/listings";
import type { ListingActionHandlers } from "./MyListingsConfig";
import type { MyListingsDialogsProps } from "./MyListingsDialogs";
import { resolveListingTypeFromTab } from "@/lib/listings/listingPresentation";
import { useListingDialogState } from './useListingDialogState';

export function useMyListingsModals(...args: Parameters<typeof useListingDialogState>) {
    const listingDialogStateState = useListingDialogState(...args);
    const {
        subTab, handleDeleteAd, handleDeleteService, handleDeleteSpare, handleDeactivateAd,
        handleDeactivateService, handleDeactivateSpare, handleActivateAd, handleActivateService,
        handleActivateSpare, handleMarkAdSold, handleMarkSpareSold, handleRepostAd, handleRepostService,
        handleRepostSpare, fetchMyAds, adToDelete, setAdToDelete, isDeleteAdOpen, setIsDeleteAdOpen,
        adToDeactivate, setAdToDeactivate, isDeactivateOpen, setIsDeactivateOpen, adToActivate,
        setAdToActivate, isActivateOpen, setIsActivateOpen, adToSell, setAdToSell, isSoldOpen,
        setIsSoldOpen, soldReason, setSoldReason, isSelling, setIsSelling, spareToSell, setSpareToSell,
        isSparesSoldOpen, setIsSparesSoldOpen, sparesSoldReason, setSparesSoldReason, isSpareSelling,
        setIsSpareSelling, boostAd, setBoostAd, isBoostOpen, setIsBoostOpen,
    } = listingDialogStateState;

  const [pending, setPending] = useState(false);
  const runDecision = async (action: () => Promise<void>) => {
    if (pending) return;
    setPending(true);
    try {
      await action();
    } catch {
      // useUserListingManagement publishes the error. Keep the selection for retry.
    } finally {
      setPending(false);
    }
  };

  const confirmDeleteAd = async () => {
    if (!adToDelete) return;
    const type = resolveListingTypeFromTab(subTab);
    if (type === "ad") await handleDeleteAd(adToDelete.id);
    else if (type === "service") await handleDeleteService(adToDelete.id);
    else await handleDeleteSpare(adToDelete.id);
    setIsDeleteAdOpen(false);
    setAdToDelete(null);
  };

  const confirmDeactivate = async () => {
    if (!adToDeactivate) return;
    const type = resolveListingTypeFromTab(subTab);
    if (type === "ad") await handleDeactivateAd(adToDeactivate.id);
    else if (type === "service") await handleDeactivateService(adToDeactivate.id);
    else await handleDeactivateSpare(adToDeactivate.id);
    setIsDeactivateOpen(false);
    setAdToDeactivate(null);
  };

  const confirmActivate = async () => {
    if (!adToActivate) return;
    const type = resolveListingTypeFromTab(subTab);
    if (type === "ad") await handleActivateAd(adToActivate.id);
    else if (type === "service") await handleActivateService(adToActivate.id);
    else await handleActivateSpare(adToActivate.id);
    setIsActivateOpen(false);
    setAdToActivate(null);
  };

  const confirmSold = async () => {
    if (!adToSell || !soldReason) return;
    setIsSelling(true);
    try {
      await handleMarkAdSold(adToSell.id, soldReason);
    } finally {
      setIsSelling(false);
      setAdToSell(null);
      setIsSoldOpen(false);
    }
  };

  const confirmSoldSpare = async () => {
    if (!spareToSell || !sparesSoldReason) return;
    setIsSpareSelling(true);
    try {
      await handleMarkSpareSold(spareToSell.id, sparesSoldReason);
    } finally {
      setIsSpareSelling(false);
      setSpareToSell(null);
      setIsSparesSoldOpen(false);
    }
  };

  const actionHandlers: ListingActionHandlers = {
    onDelete: (listing: UserListing) => { setAdToDelete(listing); setIsDeleteAdOpen(true); },
    onDeactivate: (listing: UserListing) => { setAdToDeactivate(listing); setIsDeactivateOpen(true); },
    onActivate: (listing: UserListing) => { setAdToActivate(listing); setIsActivateOpen(true); },
    onMarkSoldAd: (listing: UserListing) => { setAdToSell(listing); setSoldReason(null); setIsSoldOpen(true); },
    onMarkSoldSpare: (listing: UserListing) => { setSpareToSell(listing); setSparesSoldReason(null); setIsSparesSoldOpen(true); },
    onRepostAd: (id: string) => handleRepostAd(id),
    onRepostService: (id: string) => handleRepostService(id),
    onRepostSpare: (id: string) => handleRepostSpare(id),
    onBoost: (listing: UserListing) => { setBoostAd(listing); setIsBoostOpen(true); },
  };

  const dialogProps: MyListingsDialogsProps = {
    pending,
    adToDelete,
    isDeleteAdOpen,
    setIsDeleteAdOpen,
    confirmDeleteAd: () => runDecision(confirmDeleteAd),
    adToDeactivate,
    isDeactivateOpen,
    setIsDeactivateOpen,
    confirmDeactivate: () => runDecision(confirmDeactivate),
    adToActivate,
    isActivateOpen,
    setIsActivateOpen,
    confirmActivate: () => runDecision(confirmActivate),
    isSoldOpen,
    setIsSoldOpen,
    soldReason,
    setSoldReason,
    isSelling,
    confirmSold,
    isSparesSoldOpen,
    setIsSparesSoldOpen,
    sparesSoldReason,
    setSparesSoldReason,
    isSpareSelling,
    confirmSoldSpare,
    boostAd,
    isBoostOpen,
    setIsBoostOpen,
    onBoostPlanPurchased: () => {
      void fetchMyAds();
    },
  };

  return { actionHandlers, dialogProps };
}
