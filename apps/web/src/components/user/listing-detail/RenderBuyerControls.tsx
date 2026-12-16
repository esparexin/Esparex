import { Button } from "@esparex/ui";
import { Info, CheckCircle, Trash2 } from "@esparex/ui";
import { useListingActionsView } from './useListingActionsView';

export function renderBuyerControls(useListingActionsViewState: NonNullable<ReturnType<typeof useListingActionsView>>) {
    const { onDeleteClick, onMarkSoldClick } = useListingActionsViewState;
    return (
        <div className="md:hidden">
          <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-border shadow-lg z-40">
            <div className="px-4 py-1.5 bg-muted border-b border-border">
              <p className="text-caption text-center text-foreground-secondary font-medium">
                <Info className="h-3 w-3 inline mr-1 text-foreground-subtle" />
                This listing is no longer active
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 px-3 pt-2.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
              <Button
                variant="outline"
                className="flex flex-col gap-1 h-11 text-caption font-semibold"
                onClick={onMarkSoldClick}
              >
                <CheckCircle className="h-5 w-5 text-success" />
                Mark Sold
              </Button>
              <Button
                variant="outline"
                className="flex flex-col gap-1 h-11 text-caption font-semibold text-destructive border-destructive/20 hover:bg-destructive/10"
                onClick={onDeleteClick}
              >
                <Trash2 className="h-5 w-5" />
                Delete
              </Button>
            </div>
          </div>
        </div>
    );
}
