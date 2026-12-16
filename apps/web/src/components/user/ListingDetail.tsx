"use client";
import { Breadcrumbs } from "./Breadcrumbs";
import { ListingDetailShell } from "./listing-detail/AdDetailShell";
import dynamic from "next/dynamic";
import { ROUTES } from "@/lib/routeUtils";
import { type ListingDetailProps } from './listingDetailProps';
import { useListingView } from './useListingView';
import { renderListingBody } from './RenderListingBody';

const ListingDetailDialogs = dynamic(
  () => import("./listing-detail/ListingDetailDialogs").then((mod) => mod.ListingDetailDialogs),
  { ssr: false }
);

export function ListingDetail(props: ListingDetailProps) {
    const listingViewState = useListingView(props);
    const {
        navigateTo, ad, refetch, isLoading, error, showReportDialog, showBoostDialog, showSoldDialog,
        setShowReportDialog, setShowBoostDialog, setShowSoldDialog, categoryLabel, categoryRoute,
        locationLabel, isService, isSparePart, showAnalyticsDialog, setShowAnalyticsDialog,
        isAnalyticsLoading, analyticsSummary, showDeleteDialog, setShowDeleteDialog, isDeleting,
        listingUnavailableMessage, handleSoldConfirm, handleDeleteConfirm, handleListingUnavailable,
    } = listingViewState;

  return (
    <ListingDetailShell
      isLoading={isLoading}
      error={error}
      notFound={!isLoading && (!ad || !!listingUnavailableMessage)}
      notFoundTitle={listingUnavailableMessage ? "Listing unavailable" : undefined}
      notFoundMessage={listingUnavailableMessage || undefined}
      onRetry={() => refetch()}
    >
      {ad && (
        <>
          <Breadcrumbs
            items={[
              { label: "Home", onClick: () => navigateTo(ROUTES.HOME) },
              {
                label: isService ? "Browse Services" : isSparePart ? "Browse Spare Parts" : "Browse Ads",
                onClick: () => navigateTo(
                  isService ? ROUTES.BROWSE_SERVICES
                  : isSparePart ? ROUTES.BROWSE_SPARE_PARTS
                  : ROUTES.BROWSE
                ),
              },
              {
                label: categoryLabel,
                onClick: () => categoryRoute
                  ? navigateTo(ROUTES.CATEGORY, undefined, categoryRoute)
                  : navigateTo(ROUTES.BROWSE)
              },
              { label: locationLabel },
              { label: ad.title },
            ]}
          />

          {renderListingBody(listingViewState)}

          <ListingDetailDialogs
            ad={ad}
            showReportDialog={showReportDialog}
            setShowReportDialog={setShowReportDialog}
            showBoostDialog={showBoostDialog}
            setShowBoostDialog={setShowBoostDialog}
            showSoldDialog={showSoldDialog}
            setShowSoldDialog={setShowSoldDialog}
            showDeleteDialog={showDeleteDialog}
            setShowDeleteDialog={setShowDeleteDialog}
            showAnalyticsDialog={showAnalyticsDialog}
            setShowAnalyticsDialog={setShowAnalyticsDialog}
            analyticsSummary={analyticsSummary}
            isAnalyticsLoading={isAnalyticsLoading}
            isDeleting={isDeleting}
            onDeleteConfirm={handleDeleteConfirm}
            onSoldConfirm={handleSoldConfirm}
            onListingUnavailable={handleListingUnavailable}
          />
        </>
      )}
    </ListingDetailShell>
  );
}
