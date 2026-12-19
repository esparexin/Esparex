"use client";
import React, { useState } from "react";
import { useSavedAdsQuery } from "@/hooks/queries/useListingsQuery";
import { unsaveAd, type SavedAd } from "@/lib/api/user/users";
import { notify } from "@/lib/feedback";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/hooks/queries/queryKeys";

interface SavedAdsTabProps {
  navigateTo: (page: string) => void;
}

export function useSavedAdsTabModel({ navigateTo }: SavedAdsTabProps) {

  const queryClient = useQueryClient();
  const { data: savedAds = [], isLoading, isError } = useSavedAdsQuery();
  const [removingId, setRemovingId] = useState<string | null>(null);

  const [message, setMessage] = useState("");

  const handleUnsave = async (adId: string | number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const idStr = String(adId);
    setMessage("");
    setRemovingId(idStr);

    try {
      await unsaveAd(idStr);
      queryClient.setQueryData<SavedAd[]>(queryKeys.ads.saved(), (prev = []) =>
        prev.filter((ad) => String(ad.id) !== idStr)
      );
      setMessage("Ad removed from saved");
    } catch {
      notify.error("Failed to remove ad");
    } finally {
      setRemovingId(null);
    }
  };

    return { navigateTo, savedAds, isLoading, isError, removingId, handleUnsave, message };
}
