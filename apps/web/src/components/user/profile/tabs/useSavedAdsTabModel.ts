"use client";
import React, { useState } from "react";
import { useSavedAdsQuery, useSavedAdMutation } from "@/hooks/queries/useListingsQuery";
import { notify } from "@/lib/feedback";

interface SavedAdsTabProps {
  navigateTo: (page: string) => void;
}

export function useSavedAdsTabModel({ navigateTo }: SavedAdsTabProps) {

  const { changeSaved } = useSavedAdMutation();
  const { data: savedAds = [], isLoading, isError, isFetching, refetch } = useSavedAdsQuery({ revalidateOnEntry: true });
  const [removingId, setRemovingId] = useState<string | null>(null);

  const [message, setMessage] = useState("");

  const handleUnsave = async (adId: string | number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const idStr = String(adId);
    setMessage("");
    setRemovingId(idStr);

    try {
      if (await changeSaved({ id: idStr, remove: true })) setMessage("Ad removed from saved");
    } catch {
      notify.error("Failed to remove ad");
    } finally {
      setRemovingId(null);
    }
  };

    return { navigateTo, savedAds, isLoading, isError, isFetching, refetch, removingId, handleUnsave, message };
}
