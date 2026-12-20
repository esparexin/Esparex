"use client";
import { Breadcrumbs } from "./Breadcrumbs";
import { ListingDetailShell } from "./listing-detail/AdDetailShell";
import dynamic from "next/dynamic";
import { ROUTES, resolveDetailNavigation } from "@/lib/routeUtils";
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
        ad, refetch, isLoading, error, showReportDialog, showBoostDialog, showSoldDialog,
        setShowReportDialog, setShowBoostDialog, setShowSoldDialog, categoryLabel, categoryRoute,
        isService, isSparePart, showAnalyticsDialog, setShowAnalyticsDialog,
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
            compactCurrent
            className="mx-auto w-full max-w-7xl px-4 pt-px sm:px-6 lg:px-8"
            items={[
              { label: "Home", href: resolveDetailNavigation([ROUTES.HOME]) },
              {
                label: isService ? "Services" : isSparePart ? "Spare Parts" : "Ads",
                href: resolveDetailNavigation([
                  isService ? ROUTES.BROWSE_SERVICES : isSparePart ? ROUTES.BROWSE_SPARE_PARTS : ROUTES.BROWSE,
                ]),
              },
              {
                label: categoryLabel,
                href: categoryRoute
                  ? resolveDetailNavigation([ROUTES.CATEGORY, undefined, categoryRoute])
                  : resolveDetailNavigation([ROUTES.BROWSE]),
              },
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
