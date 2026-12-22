"use client";

import { useCallback, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useAuthModal } from "@/context/AuthModalContext";
import { useSavedAdsQuery, useSavedAdMutation } from "@/hooks/queries/useListingsQuery";
import { notify } from "@/lib/feedback";
import { haptics } from "@/lib/haptics";

export interface UseFavoriteAdReturn {
  isSaved: boolean;
  toggleSave: (adId: string | number, e?: React.MouseEvent) => Promise<void>;
  isLoading: boolean;
}

/**
 * Hook to manage listing favorite/saved state with auth gating and optimistic updates.
 */
export function useFavoriteAd(
  adId: string | number,
  explicitIsSaved?: boolean
): UseFavoriteAdReturn {
  const { changeSaved, isPending, variables } = useSavedAdMutation();
  const { user, status } = useAuth();
  const { showLogin } = useAuthModal();
  const isAuthenticated = status === "authenticated" && Boolean(user);

  const { data: savedAds = [], isLoading } = useSavedAdsQuery({
    enabled: isAuthenticated && explicitIsSaved === undefined,
  });

  const isSaved = useMemo(() => {
    if (explicitIsSaved !== undefined) return explicitIsSaved;
    if (!isAuthenticated) return false;
    const targetIdStr = String(adId);
    return savedAds.some((saved) => String(saved.id) === targetIdStr);
  }, [explicitIsSaved, isAuthenticated, savedAds, adId]);

  const toggleSave = useCallback(
    async (_id: string | number, e?: React.MouseEvent) => {
      if (e) {
        e.stopPropagation();
        e.preventDefault();
      }
      haptics.toggle();

      if (!isAuthenticated) {
        showLogin();
        return;
      }

      try {
        if (await changeSaved({ id: adId, remove: isSaved })) {
          notify.success(isSaved ? "Removed from favorites" : "Saved to favorites");
        }
      } catch {
        notify.error("Failed to update favorite status");
      }
    },
    [adId, isSaved, isAuthenticated, showLogin, changeSaved]
  );

  const saving = isPending && String(variables?.id) === String(adId);
  return {
    isSaved: saving ? !variables?.remove : isSaved,
    toggleSave,
    isLoading: isLoading || saving,
  };
}
