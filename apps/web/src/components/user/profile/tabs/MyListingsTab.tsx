import { UserListingsTemplate } from "@/components/user/shared/UserListingsTemplate";
import { type ListingSubTab } from "./MyListingsConfig";
import { MyListingsDialogs } from "./MyListingsDialogs";
import { buildMyListingsSectionConfig } from "./MyListingsSectionConfig";
import { type MyListingsTabProps, useListingTabs, LISTINGS_PER_PAGE } from './useListingTabs';
import { useListingSections } from './useListingSections';

export function MyListingsTab(props: MyListingsTabProps) {
    const listingTabsState = useListingTabs(props);
    const listingSectionsState = useListingSections(listingTabsState);
    const {
        adCounts, navigateTo, visibleSubTabs, showPendingBanner, subTab, currentPage, adsStatus,
        servicesStatus, spareStatus, handleStatusChange, handleSubTabChange, handlePageChange,
    } = listingTabsState;
    const {
        myAds, adsPagination, loadingAds, adsError, fetchMyAds, myServices, servicesPagination,
        loadingServices, servicesError, fetchMyServices, mySpare, sparePagination, loadingSpare,
        spareError, fetchMySpare, actionHandlers, dialogProps,
    } = listingSectionsState;

  // Section Configuration
  const currentConfig = buildMyListingsSectionConfig({
    subTab,
    adsStatus,
    servicesStatus,
    spareStatus,
    handleStatusChange,
    adCounts,
    myAds,
    loadingAds,
    adsError,
    fetchMyAds,
    myServices,
    loadingServices,
    servicesError,
    fetchMyServices,
    mySpare,
    loadingSpare,
    spareError,
    fetchMySpare,
    navigateTo: (page) => navigateTo(page),
    actionHandlers,
    adsPagination,
    servicesPagination,
    sparePagination,
    currentPage,
    handlePageChange,
    listingsPerPage: LISTINGS_PER_PAGE,
  });

  return (
    <div className="space-y-4">
      <UserListingsTemplate
        title={currentConfig.title}
        icon={currentConfig.icon}
        subTabs={visibleSubTabs}
        activeSubTab={subTab}
        onSubTabChange={(v) => handleSubTabChange(v as ListingSubTab)}
        statusTabs={currentConfig.statusTabs}
        selectedStatus={currentConfig.selectedStatus}
        onStatusChange={currentConfig.onStatusChange}
        getStatusCount={currentConfig.getStatusCount}
        onPost={currentConfig.onPost}
        postLabel={currentConfig.postLabel}
        items={currentConfig.items}
        loading={currentConfig.loading}
        error={currentConfig.error}
        onRetry={currentConfig.onRetry}
        getItemKey={(item) => item.id}
        renderItem={(item) => currentConfig.render(item)}
        emptyState={{
          icon: currentConfig.icon,
          title: currentConfig.emptyTitle,
          description: currentConfig.emptyDesc,
        }}
        pagination={currentConfig.pagination}
      />

      {showPendingBanner && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 flex items-start gap-3 text-body"
        >
          <span className="mt-0.5 text-warning-dark dark:text-warning shrink-0" aria-hidden="true">⏳</span>
          <div>
            <p className="font-semibold text-warning-dark dark:text-warning">Business verification is under review.</p>
            <p className="text-warning-dark dark:text-warning mt-0.5">
              You&apos;ll be able to post Services and Spare Parts after your application is approved.
            </p>
          </div>
        </div>
      )}

      <MyListingsDialogs {...dialogProps} />
    </div>
  );
}
