import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@esparex/ui";
import { AlertTriangle, Loader2 } from "@esparex/ui";
import { useDeletionForm } from './useDeletionForm';
import { renderDeleteReasons } from './RenderDeleteReasons';
import { type DeleteAccountDialogProps } from './deleteAccountDialogSupport';

export function DeleteAccountDialog(props: DeleteAccountDialogProps) {
    const deletionFormState = useDeletionForm(props);
    const { open, onOpenChange, onDelete, isDeleting, isLocked } = deletionFormState;

    return (
        <Dialog open={open} onOpenChange={isLocked ? undefined : onOpenChange}>
            <DialogContent data-keyboard-anchor="inset" padding="none" className="max-w-[calc(100vw-2rem)] sm:max-w-[420px] overflow-hidden rounded-2xl shadow-xl">
                {/* Header */}
                <DialogHeader className="mb-0 shrink-0 border-b border-border/60 bg-card px-4 py-3 sm:px-5 sm:py-3.5 pr-11">
                    <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-full bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
                            <AlertTriangle className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                            <DialogTitle>
                                Delete Account
                            </DialogTitle>
                            <DialogDescription>
                                Permanent action • Data cannot be recovered
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                {/* Form Body */}
                {renderDeleteReasons(deletionFormState)}

                {/* Footer */}
                <DialogFooter className="mt-0 shrink-0 border-t border-border/50 bg-muted/20 px-4 py-2.5 sm:px-5 sm:py-3 flex flex-row items-center justify-end gap-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={isLocked}
                        size="sm"
                        className="h-9 px-3.5 rounded-xl border-border font-semibold text-caption hover:bg-muted"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        onClick={onDelete}
                        disabled={isLocked}
                        aria-busy={isDeleting}
                        size="sm"
                        className="h-9 px-3.5 rounded-xl font-semibold text-caption shadow-sm"
                    >
                        {isDeleting ? (
                            <>
                                <Loader2 className="mr-1.5 size-[theme(spacing[3.5])] animate-spin" aria-hidden="true" />
                                Deleting...
                            </>
                        ) : (
                            "Delete Account"
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
