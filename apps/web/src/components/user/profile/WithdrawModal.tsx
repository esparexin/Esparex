import { ConfirmationDialog } from "@esparex/ui";

export function WithdrawModal({
    open, pending,
    onOpenChange,
    onConfirm,
}: {
    open: boolean;
    pending: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: () => void;
}) {
    return (
        <ConfirmationDialog open={open} destructive title="Withdraw application?"
            description="Withdrawing your business application cannot be undone."
            pending={pending} pendingLabel="Withdrawing…" confirmLabel="Withdraw" onCancel={() => onOpenChange(false)} onConfirm={onConfirm} />
    );
}
