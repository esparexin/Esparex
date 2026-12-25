"use client";
import { DeleteListingDialog } from "../shared/DeleteListingDialog";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@esparex/ui";
import dynamic from "next/dynamic";
import { TrendingUp } from "@esparex/ui";
import { formatAppDateTime } from "@/lib/formatters";
import { type ListingDetailDialogsProps } from './listingDialogProps';

const ReportAdDialog = dynamic(
  () => import("../ReportAdDialog").then((mod) => mod.ReportAdDialog),
  { ssr: false }
);

const BoostPlanDialog = dynamic(
  () => import("../BoostPlanDialog").then((mod) => mod.BoostPlanDialog),
  { ssr: false }
);

const MarkAsSoldDialog = dynamic(
  () => import("../shared/MarkAsSoldDialog").then((mod) => mod.MarkAsSoldDialog),
  { ssr: false }
);

export function ListingDetailDialogs({
  ad,
  showReportDialog,
  setShowReportDialog,
  showBoostDialog,
  setShowBoostDialog,
  showSoldDialog,
  setShowSoldDialog,
  showDeleteDialog,
  setShowDeleteDialog,
  showAnalyticsDialog,
  setShowAnalyticsDialog,
  analyticsSummary,
  isAnalyticsLoading,
  isDeleting,
  onDeleteConfirm,
  onSoldConfirm,
  onListingUnavailable,
}: ListingDetailDialogsProps) {
  return (
    <>
      <ReportAdDialog
        adId={ad.id}
        adTitle={ad.title}
        open={showReportDialog}
        onOpenChange={setShowReportDialog}
      />

      <BoostPlanDialog
        adId={ad.id}
        adTitle={ad.title}
        open={showBoostDialog}
        onOpenChange={setShowBoostDialog}
        isSpotlight={Boolean(ad.isSpotlight)}
        isBoosted={Boolean(ad.isBoosted)}
        adExpiresAt={ad.expiresAt}
        onListingUnavailable={onListingUnavailable}
      />

      <MarkAsSoldDialog
        adTitle={ad.title}
        open={showSoldDialog}
        onOpenChange={setShowSoldDialog}
        onSoldConfirm={onSoldConfirm}
      />

      <Dialog open={showAnalyticsDialog} onOpenChange={setShowAnalyticsDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-link" />
              Listing analytics
            </DialogTitle>
            <DialogDescription>
              Live performance snapshot for this listing.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-border bg-muted/50 p-4">
              <p className="text-tiny font-semibold uppercase tracking-wide text-muted-foreground">Total views</p>
              <p className="mt-2 text-h2 font-bold text-foreground">
                {isAnalyticsLoading ? "..." : analyticsSummary?.total ?? 0}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-muted/50 p-4">
              <p className="text-tiny font-semibold uppercase tracking-wide text-muted-foreground">Unique viewers</p>
              <p className="mt-2 text-h2 font-bold text-foreground">
                {isAnalyticsLoading ? "..." : analyticsSummary?.unique ?? 0}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="text-tiny font-semibold uppercase tracking-wide text-muted-foreground">Last activity</p>
            <p className="mt-2 text-body text-foreground-secondary">
              {isAnalyticsLoading
                ? "Loading latest activity..."
                : analyticsSummary?.lastViewedAt
                  ? formatAppDateTime(analyticsSummary.lastViewedAt)
                  : "No recent viewer activity yet."}
            </p>
          </div>
        </DialogContent>
      </Dialog>

      <DeleteListingDialog open={showDeleteDialog} title={ad.title} status={ad.status} pending={isDeleting}
        onCancel={() => setShowDeleteDialog(false)} onConfirm={onDeleteConfirm} />
    </>
  );
}
