"use client";
import { useMemo, useReducer, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { canUserPerformAction } from "../../lib/logic/ownership";
import { useListingDetailQuery, useSavedAdsQuery } from "@/hooks/queries/useListingsQuery";
import { useAuth } from "@/context/AuthContext";
import { useViewTracking } from "./hooks/useViewTracking";
import { useAdStatus } from "./hooks/useAdStatus";
import { usePhoneReveal } from "./hooks/usePhoneReveal";
import { useAnalyticsDialog } from "./hooks/useAnalyticsDialog";
import { adDetailUiReducer, initialAdDetailUiState } from "./listing-detail/adDetailUiState";
import { useRouter } from "next/navigation";
import { resolveListingCategoryBrowseValue, resolveListingCategoryLabel, resolveListingLocationLabel } from "@/lib/listings/listingPresentation";
import { useListingDetailActions } from "@/hooks/listings/useListingDetailActions";
import { type ListingDetailProps } from './listingDetailProps';

export function useListingView({
  adId,
  initialAd,
  navigateTo,
  navigateBack,
  user: userProp,
  canonicalBasePath,
}: ListingDetailProps) {

  const queryClient = useQueryClient();
  const router = useRouter();
  const { user: authUser, isAuthResolved } = useAuth();
  const user = authUser ?? userProp;

  const { data: ad, isLoading: queryLoading, error: queryError, refetch } = useListingDetailQuery(
    adId ? String(adId) : "",
    { enabled: Boolean(adId) && !initialAd, initialData: initialAd ?? undefined }
  );

  const isLoading = !ad && queryLoading;
  const error = queryError instanceof Error ? queryError.message : null;

  const [uiState, dispatchUi] = useReducer(adDetailUiReducer, initialAdDetailUiState);
  const { showReportDialog, showBoostDialog, showSoldDialog } = uiState;

  const setShowReportDialog = useCallback((payload: boolean) => dispatchUi({ type: "setShowReportDialog", payload }), []);
  const setShowBoostDialog = useCallback((payload: boolean) => dispatchUi({ type: "setShowBoostDialog", payload }), []);
  const setShowSoldDialog = useCallback((payload: boolean) => dispatchUi({ type: "setShowSoldDialog", payload }), []);

  const { data: savedAds = [] } = useSavedAdsQuery({ enabled: !!user });
  const categoryLabel = resolveListingCategoryLabel(ad, "Category");
  const categoryRoute = resolveListingCategoryBrowseValue(ad);
  const locationLabel = resolveListingLocationLabel(ad?.location, "full");

  const viewCount = typeof ad?.views === "number" ? ad.views : (ad?.views && typeof ad.views === "object" ? (ad.views as { total: number }).total || 0 : 0);

  // Derive listing domain context from canonicalBasePath (authoritative) with
  // ad.listingType as a safe fallback for cases where the prop is unavailable.
  const isService = canonicalBasePath === "/services" || ad?.listingType === "service";
  const isSparePart = canonicalBasePath === "/spare-part-listings" || ad?.listingType === "spare_part";
  const { adStatus, setSoldOverride } = useAdStatus(ad);
  const { revealedPhone, phoneMessage, isPhoneLoading, handleRevealPhone } = usePhoneReveal(ad, user, router);
  const { showAnalyticsDialog, setShowAnalyticsDialog, isAnalyticsLoading, analyticsSummary } = useAnalyticsDialog(ad, viewCount);

  const isFavorited = useMemo(() => Boolean(user && adId && savedAds.some((saved) => String(saved.id) === String(adId))), [adId, savedAds, user]);
  const isOwner = canUserPerformAction(ad ? { sellerId: ad.sellerId } : null, user || null);
  useViewTracking(ad?.id, isOwner, queryClient);

  const isPendingOwner = Boolean(isOwner && ad?.status === "pending");
  const isActiveSpotlight = Boolean(ad?.isSpotlight);
  const sellerDisplayName = ad?.isBusiness && ad.businessName ? ad.businessName : (ad?.sellerName || "Seller");

  const {
    showDeleteDialog,
    setShowDeleteDialog,
    isDeleting,
    listingUnavailableMessage,
    handleEdit,
    handleMarkSoldClick,
    handleSoldConfirm,
    handlePromote,
    handleDeleteClick,
    handleDeleteConfirm,
    handleChatWithSeller,
    handleFavorite,
    handleShare,
    handleReport,
    handleListingUnavailable,
  } = useListingDetailActions({
    ad: ad ?? undefined,
    user: user ?? undefined,
    isAuthResolved,
    isOwner,
    isFavorited,
    adStatus,
    categoryLabel,
    navigateTo,
    navigateBack,
    refetch,
    setSoldOverride,
    setShowReportDialog,
    setShowBoostDialog,
    setShowSoldDialog,
  });

  const images = ad?.images || [];

    return {
        navigateTo, ad, refetch, isLoading, error, showReportDialog, showBoostDialog, showSoldDialog,
        setShowReportDialog, setShowBoostDialog, setShowSoldDialog, categoryLabel, categoryRoute,
        locationLabel, viewCount, isService, isSparePart, adStatus, revealedPhone, phoneMessage,
        isPhoneLoading, handleRevealPhone, showAnalyticsDialog, setShowAnalyticsDialog,
        isAnalyticsLoading, analyticsSummary, isFavorited, isOwner, isPendingOwner, isActiveSpotlight,
        sellerDisplayName, showDeleteDialog, setShowDeleteDialog, isDeleting, listingUnavailableMessage,
        handleEdit, handleMarkSoldClick, handleSoldConfirm, handlePromote, handleDeleteClick,
        handleDeleteConfirm, handleChatWithSeller, handleFavorite, handleShare, handleReport,
        handleListingUnavailable, images,
    };
}
