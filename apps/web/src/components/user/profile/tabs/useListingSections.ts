import { useProfileListings } from "./useProfileListings";
import { useMyListingsModals } from "./useMyListingsModals";
import { useListingTabs, LISTINGS_PER_PAGE } from './useListingTabs';

export function useListingSections(listingTabsState: ReturnType<typeof useListingTabs>) {
    const { user, subTab, currentPage, adsStatus, servicesStatus, spareStatus } = listingTabsState;

  // Dynamic Data Fetching
  const {
    listings: myAds,
    pagination: adsPagination,
    loading: loadingAds,
    error: adsError,
    handleDelete: handleDeleteAd,
    handleMarkSold: handleMarkAdSold,
    handleDeactivate: handleDeactivateAd,
    handleActivate: handleActivateAd,
    handleRepost: handleRepostAd,
    refetch: fetchMyAds
  } = useProfileListings({
    type: "ads",
    activeSubTab: subTab,
    user,
    statusFilter: adsStatus,
    page: currentPage,
    limit: LISTINGS_PER_PAGE,
  });

  const {
    listings: myServices,
    pagination: servicesPagination,
    loading: loadingServices,
    error: servicesError,
    handleDelete: handleDeleteService,
    handleDeactivate: handleDeactivateService,
    handleActivate: handleActivateService,
    handleRepost: handleRepostService,
    refetch: fetchMyServices
  } = useProfileListings({
    type: "services",
    activeSubTab: subTab,
    user,
    statusFilter: servicesStatus,
    page: currentPage,
    limit: LISTINGS_PER_PAGE,
  });

  const {
    listings: mySpare,
    pagination: sparePagination,
    loading: loadingSpare,
    error: spareError,
    handleDelete: handleDeleteSpare,
    handleMarkSold: handleMarkSpareSold,
    handleDeactivate: handleDeactivateSpare,
    handleActivate: handleActivateSpare,
    handleRepost: handleRepostSpare,
    refetch: fetchMySpare
  } = useProfileListings({
    type: "spare-parts",
    activeSubTab: subTab,
    user,
    statusFilter: spareStatus,
    page: currentPage,
    limit: LISTINGS_PER_PAGE,
  });

  // Modal State & Handlers
  const { actionHandlers, dialogProps } = useMyListingsModals({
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
  });

    return {
        myAds, adsPagination, loadingAds, adsError, fetchMyAds, myServices, servicesPagination,
        loadingServices, servicesError, fetchMyServices, mySpare, sparePagination, loadingSpare,
        spareError, fetchMySpare, actionHandlers, dialogProps,
    };
}
