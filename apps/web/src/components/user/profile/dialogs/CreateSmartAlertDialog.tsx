"use client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@esparex/ui";
import { Button } from "@esparex/ui";
import { scrollToFirstError } from "@/lib/formHelpers";
import { Bell, Check } from "@esparex/ui";
import { type CreateSmartAlertDialogProps } from './alertDialogProps';
import { useAlertLocation } from './useAlertLocation';
import { useAlertLocationHandlers } from './useAlertLocationHandlers';
import { renderSmartAlertForm } from './RenderSmartAlertForm';

export function CreateSmartAlertDialog(props: CreateSmartAlertDialogProps) {
    const alertLocationState = useAlertLocation(props);
    const alertLocationHandlersState = useAlertLocationHandlers(alertLocationState);
    const { open, onOpenChange, onSubmit, onCancel, isEditing, isMutating, selectedLocation } = alertLocationState;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                variant="bottomSheet" data-keyboard-anchor="responsive"
                className="sm:max-w-[500px] w-full p-4 sm:p-6 gap-0 shadow-2xl flex flex-col overflow-hidden"
            >
                {/* Fixed Header */}
                <DialogHeader className="space-y-1 text-left pb-3 border-b border-border shrink-0">
                    <DialogTitle className="flex items-center gap-2.5 text-body-lg sm:text-h4 font-bold">
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
                            <Bell className="h-4 w-4" />
                        </div>
                        <span>{isEditing ? "Edit Smart Alert" : "Create Smart Alert"}</span>
                    </DialogTitle>
                    <DialogDescription className="sr-only">
                        Set search criteria to receive real-time notifications for matching ads.
                    </DialogDescription>
                </DialogHeader>

                {/* Scrollable Form Body */}
                <form
                    onSubmit={async (e) => {
                        e.preventDefault();
                        const current = e.currentTarget;
                        await onSubmit(selectedLocation);
                        requestAnimationFrame(() => current.isConnected && scrollToFirstError({ current }));
                    }}
                    className="flex flex-col flex-1 min-h-0"
                >
                    {renderSmartAlertForm(alertLocationState, alertLocationHandlersState)}

                    {/* Fixed Footer Outside Scroll Area */}
                    {/* F-V6: safe-area bottom padding for home-indicator devices
                        (was missing; buttons sat at the raw bottom edge).
                        Matches ReportAdDialog footer pattern. */}
                    <DialogFooter className="mt-0 shrink-0 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-border/80 bg-card flex flex-row items-center gap-3">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onCancel}
                            disabled={isMutating}
                            className="flex-1 h-11 rounded-xl text-body font-semibold cursor-pointer"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            variant="contrast"
                            disabled={isMutating}
                            className="flex-1 font-bold shadow-md cursor-pointer"
                        >
                            {isMutating ? (
                                "Saving..."
                            ) : (
                                <>
                                    <Check className="mr-1.5 h-4 w-4" />
                                    {isEditing ? "Save Changes" : "Create Alert"}
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
