import { Button } from "@esparex/ui";
import { Info, Edit2 } from "@esparex/ui";
import { useListingActionsView } from './useListingActionsView';
import { SpotlightOrBoostButton } from './ListingBottomActionsSupport';

export function renderContactActions(useListingActionsViewState: NonNullable<ReturnType<typeof useListingActionsView>>) {
    const { isSpotlight, onEditClick, onMarkSoldClick, onPromoteClick } = useListingActionsViewState;
    return (
        <div className="md:hidden">
          <div className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-md border-t border-border shadow-lg z-40">
            {/* Owner Notice */}
            <div className="px-4 py-1.5 bg-success/10 border-b border-success/20">
              <p className="text-caption text-center text-success">
                <Info className="h-3 w-3 inline mr-1" />
                You&apos;re viewing your active listing
              </p>
            </div>

            {/* Action Bar */}
            <div className="grid grid-cols-3 gap-1.5 px-2 pt-2.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
              {/* Edit */}
              <Button
                variant="outline"
                className="flex flex-col gap-1 h-11 text-caption rounded-xl border-border text-foreground-tertiary"
                onClick={onEditClick}
              >
                <Edit2 className="h-5 w-5" />
                Edit
              </Button>

              {/* Mark Sold */}
              <Button
                variant="outline"
                className="flex flex-col gap-1 h-11 text-caption rounded-xl border-border text-foreground-tertiary"
                onClick={onMarkSoldClick}
              >
                <svg
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"
                  />
                </svg>
                Sold
              </Button>

              {/* Promote / Spotlight Applied */}
              <SpotlightOrBoostButton isSpotlight={isSpotlight} onPromoteClick={onPromoteClick} />
            </div>
          </div>
        </div>
    );
}
