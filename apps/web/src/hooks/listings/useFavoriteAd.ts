"use client";

import { useCallback, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useAuthModal } from "@/context/AuthModalContext";
import { useSavedAdsQuery, useSavedAdMutation } from "@/hooks/queries/useListingsQuery";
import { notify } from "@/lib/feedback";
import { haptics } from "@/lib/haptics";

export type FavoriteStatus = boolean | "loading" | "unavailable";

export function useFavoriteStatus(adId: string | number | undefined, enabled: boolean, explicit?: boolean) {
  const { data, isError, isFetching, refetch } = useSavedAdsQuery({
    enabled: enabled && adId !== undefined && explicit === undefined,
  });
  const isSaved = useMemo<FavoriteStatus>(() => {
    if (explicit !== undefined) return explicit;
    if (!enabled || adId === undefined) return false;
    if (isError || !data) return isFetching ? "loading" : "unavailable";
    return data.some(item => String(item.id) === String(adId));
  }, [adId, data, enabled, explicit, isError, isFetching]);
  const retry = useCallback(() => refetch({ cancelRefetch: false }), [refetch]);
  return { isSaved, retry };
}

export interface UseFavoriteAdReturn {
  isSaved: FavoriteStatus;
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

  const { isSaved, retry } = useFavoriteStatus(adId, isAuthenticated, explicitIsSaved);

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

      if (typeof isSaved !== "boolean") {
        if (isSaved === "unavailable") await retry();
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
    [adId, isSaved, isAuthenticated, showLogin, changeSaved, retry]
  );

  const saving = isPending && String(variables?.id) === String(adId);
  return {
    isSaved: saving ? !variables?.remove : isSaved,
    toggleSave,
    isLoading: isSaved === "loading" || saving,
  };
}
