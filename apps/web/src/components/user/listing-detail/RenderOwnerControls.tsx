import { Button } from "@esparex/ui";
import { Info, Edit2, Trash2 } from "@esparex/ui";
import { useListingActionsView } from './useListingActionsView';

export function renderOwnerControls(useListingActionsViewState: NonNullable<ReturnType<typeof useListingActionsView>>) {
    const { onEditClick, onDeleteClick } = useListingActionsViewState;
    return (
        <div className="md:hidden">
          <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-border shadow-lg z-40">
            <div className="px-4 py-1.5 bg-warning/10 border-b border-warning/30">
              <p className="text-caption text-center text-foreground">
                <Info className="h-3 w-3 inline mr-1" />
                Waiting for admin approval
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 px-3 pt-2.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
              <Button
                variant="outline"
                className="flex flex-col gap-1 h-11 text-caption"
                onClick={onEditClick}
              >
                <Edit2 className="h-5 w-5" />
                Edit
              </Button>
              <Button
                variant="outline"
                className="flex flex-col gap-1 h-11 text-caption text-destructive border-destructive/20 hover:bg-destructive/10"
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
