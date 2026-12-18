"use client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Spinner, Zap } from "@esparex/ui";
import { SpotlightActiveNotice } from "./boost/BoostPlanCards";
import { type BoostPlanDialogProps, useBoostDialogView } from './useBoostDialogView';
import { renderBoostOverview } from './RenderBoostOverview';
import { renderBoostWallet } from './RenderBoostWallet';
import { renderBoostCatalog } from './RenderBoostCatalog';

export function BoostPlanDialog(props: BoostPlanDialogProps) {
    const boostDialogViewState = useBoostDialogView(props);
    const { open, onOpenChange, isSpotlight, isBoosted, activeCategory, isLoadingPlans, displayAdTitle } = boostDialogViewState;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* F-V4: inherit the Dialog primitive's visual-viewport-bounded max-height.
          Was max-h-[min(calc(100dvh-2rem),36rem)]: kept full layout-viewport
          height on keyboard-open, risking sitting under the iOS keyboard. */}
      <DialogContent className="max-w-md overflow-y-auto overscroll-contain p-6 rounded-2xl bg-card shadow-xl border border-border">
        <DialogHeader className="space-y-1 text-center sm:text-left">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-warning/10 flex items-center justify-center shrink-0">
              <Zap className="h-4 w-4 text-warning fill-warning" />
            </div>
            <DialogTitle className="text-body-lg font-bold text-foreground">
              Promote Listing
            </DialogTitle>
          </div>
          <DialogDescription className="text-caption text-foreground-subtle line-clamp-1">
            Promote &ldquo;{displayAdTitle}&rdquo; for maximum buyer visibility.
          </DialogDescription>
        </DialogHeader>

        {isSpotlight ? (
          <SpotlightActiveNotice onClose={() => onOpenChange(false)} />
        ) : (
          <>
            {isBoosted && activeCategory === "BOOST_AD" && (
              <div className="p-3 bg-primary/5 border border-primary/20 rounded-xl flex items-start gap-2.5 my-2">
                <Zap className="h-4 w-4 text-link shrink-0 mt-0.5" />
                <div>
                  <p className="text-caption font-bold text-link-dark">⚡ Top Ad Currently Active</p>
                  <p className="text-tiny text-link mt-0.5">
                    This listing has an active Top Ad promotion. Switch to the
                    Spotlight Ad tab above to upgrade this listing to Spotlight!
                  </p>
                </div>
              </div>
            )}

            {renderBoostOverview(boostDialogViewState)}

            {isLoadingPlans ? (
              <div className="py-8 text-center text-caption text-foreground-subtle flex items-center justify-center gap-2">
                <Spinner size="sm" /> Loading options...
              </div>
            ) : (
              renderBoostWallet(boostDialogViewState)
            )}

            {renderBoostCatalog(boostDialogViewState)}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
