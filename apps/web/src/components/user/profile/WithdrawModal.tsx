import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogAction, AlertDialogCancel, AlertTriangle } from "@esparex/ui";

export function WithdrawModal({
    open,
    onOpenChange,
    onConfirm,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: () => void;
}) {
    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent className="max-w-[calc(100%-2rem)] sm:max-w-md rounded-2xl bg-card p-5 sm:p-6 shadow-2xl border border-border">
                <div className="flex flex-col gap-4">
                    <div className="flex items-start gap-3.5">
                        <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive mt-0.5">
                            <AlertTriangle className="h-5 w-5" />
                        </div>
                        <div className="space-y-1.5 text-left min-w-0">
                            <AlertDialogTitle className="text-body-lg sm:text-h4 font-bold text-foreground tracking-tight leading-snug">
                                Withdraw application?
                            </AlertDialogTitle>
                            <AlertDialogDescription className="text-body text-foreground-secondary leading-relaxed">
                                Are you sure you want to withdraw your business application? This action cannot be undone.
                            </AlertDialogDescription>
                        </div>
                    </div>

                    <div className="flex flex-row items-center justify-end gap-2.5 pt-2">
                        <AlertDialogCancel className="h-10 flex-1 sm:flex-initial rounded-xl px-4 text-body font-semibold border-border text-foreground-secondary hover:bg-muted mt-0 cursor-pointer">
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={onConfirm}
                            className="h-10 flex-1 sm:flex-initial rounded-xl bg-destructive text-destructive-foreground px-5 text-body font-semibold hover:bg-destructive/90 shadow-sm cursor-pointer"
                        >
                            Withdraw
                        </AlertDialogAction>
                    </div>
                </div>
            </AlertDialogContent>
        </AlertDialog>
    );
}
