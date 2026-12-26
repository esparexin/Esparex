import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@esparex/ui";
import { useEffect, useRef } from "react";
import { scrollToFirstError } from "@/lib/formHelpers";
import { useDeletionForm } from './useDeletionForm';
import { renderDeleteReasons } from './RenderDeleteReasons';
import { type DeleteAccountDialogProps } from './deleteAccountDialogSupport';

export function DeleteAccountDialog(props: DeleteAccountDialogProps) {
    const deletionFormState = useDeletionForm(props);
    const { open, onOpenChange, onDelete, isDeleting, isLocked } = deletionFormState;

    const dialog = useRef<HTMLDivElement>(null);
    const { deleteAccountErrors, deleteAccountGlobalError } = deletionFormState;
    useEffect(() => {
        if (open && !isLocked && !scrollToFirstError(dialog, "nearest") && deleteAccountGlobalError) {
            dialog.current?.querySelector('[role="alert"]')?.scrollIntoView({ block: "nearest" });
        }
    }, [open, isLocked, deleteAccountErrors, deleteAccountGlobalError]);

    return (
        <Dialog open={open} onOpenChange={isLocked ? undefined : onOpenChange}>
            <DialogContent ref={dialog} hideClose={isLocked} data-keyboard-anchor="inset" padding="none"
                onInteractOutside={event => event.preventDefault()}
                className="flex flex-col gap-0 sm:max-w-[420px] overflow-hidden">
                <DialogHeader className="mb-0 shrink-0 border-b border-border bg-card py-3 pl-4 pr-12 text-left">
                    <DialogTitle>Delete account?</DialogTitle>
                    <DialogDescription className="text-body text-foreground-secondary">
                        You’ll permanently lose access to your listings, chats and saved activity.
                    </DialogDescription>
                </DialogHeader>
                {renderDeleteReasons(deletionFormState)}
                <DialogFooter className="mt-0 shrink-0 flex-row gap-2 border-t border-border px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                    <Button type="button" variant="outline" className="flex-1 px-3 sm:flex-none"
                        onClick={() => onOpenChange(false)} disabled={isLocked}>
                        Cancel
                    </Button>
                    <Button type="button" variant="destructive" className="h-auto min-h-11 grow px-3 sm:grow-0"
                        onClick={onDelete} disabled={isLocked} aria-busy={isDeleting}>
                        {isDeleting ? "Deleting…" : "Delete account"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
