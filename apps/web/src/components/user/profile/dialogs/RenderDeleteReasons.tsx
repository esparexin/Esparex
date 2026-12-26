import { focusFormControl } from "@/lib/formHelpers";
import { FormError } from "@esparex/ui";
import { Input } from "@esparex/ui";
import { Label } from "@esparex/ui";
import { Textarea } from "@esparex/ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@esparex/ui";
import { cn } from "@/lib/utils";
import type { DeleteAccountReason } from "../types";
import { DELETE_ACCOUNT_REASONS } from "../types";
import { useDeletionForm } from './useDeletionForm';
import { DELETE_REASON_LABELS } from './deleteAccountDialogSupport';

// The visual viewport may shrink after focus when a software keyboard opens.
function keepFieldVisible(body: HTMLDivElement | null) {
    if (!body || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
        focusFormControl(body.querySelector<HTMLElement>("input:focus, textarea:focus"));
    });
    observer.observe(body);
    return () => observer.disconnect();
}

export function renderDeleteReasons(deletionFormState: NonNullable<ReturnType<typeof useDeletionForm>>) {
    const {
        deleteConfirmText, setDeleteConfirmText, deleteReason, setDeleteReason, deleteFeedback,
        setDeleteFeedback, deleteAccountErrors, deleteAccountGlobalError, isLocked,
    } = deletionFormState;
    return (
        <div ref={keepFieldVisible} onFocus={event => {
            if (event.target.matches("input, textarea")) focusFormControl(event.target);
        }} className="min-h-0 scroll-pb-4 overflow-y-auto overscroll-contain px-4 py-3.5 sm:px-5 sm:py-4 space-y-3 [&_[aria-invalid=true]]:border-destructive">
            {/* Reason Dropdown */}
            <div className="space-y-1">
                <Label htmlFor="delete-account-reason" className="text-body font-semibold text-foreground-secondary">
                    Reason for leaving
                </Label>
                <Select
                    value={deleteReason}
                    onValueChange={(value) => setDeleteReason(value as DeleteAccountReason)}
                    disabled={isLocked}
                >
                    <SelectTrigger
                        id="delete-account-reason"
                        aria-describedby={deleteAccountErrors?.reason ? "delete-reason-error" : undefined}
                        aria-invalid={!!deleteAccountErrors?.reason}
                        className="h-11 rounded-xl text-body-lg md:text-body font-normal border-border bg-card shadow-sm"
                    >
                        <SelectValue placeholder="Select a reason" />
                    </SelectTrigger>
                    <SelectContent>
                        {DELETE_ACCOUNT_REASONS.map((reason) => (
                            <SelectItem key={reason} value={reason}>
                                {DELETE_REASON_LABELS[reason]}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <FormError id="delete-reason-error" message={deleteAccountErrors?.reason} />
            </div>

            {/* Optional Feedback */}
            <div className="space-y-1">
                <div className="flex items-center justify-between">
                    <Label htmlFor="delete-account-feedback" className="text-body font-semibold text-foreground-secondary">
                        Feedback <span className="font-normal text-muted-foreground">(optional)</span>
                    </Label>
                    <span className={cn("text-tiny tabular-nums", deleteFeedback.length >= 500 ? "text-destructive font-bold" : "text-muted-foreground")}>
                        {deleteFeedback.length}/500
                    </span>
                </div>
                <Textarea
                    id="delete-account-feedback"
                    aria-describedby={deleteAccountErrors?.feedback ? "delete-feedback-error" : undefined}
                    value={deleteFeedback}
                    onChange={(e) => setDeleteFeedback(e.target.value.slice(0, 500))}
                    placeholder="How could we have improved?"
                    maxLength={500}
                    disabled={isLocked}
                    rows={2}
                    className="min-h-[72px] rounded-xl text-body-lg md:text-body font-normal border-border bg-card shadow-sm resize-none p-2.5 leading-snug focus-visible:ring-1 focus-visible:ring-primary/20 focus-visible:border-primary"
                    aria-invalid={!!deleteAccountErrors?.feedback}
                />
                <FormError id="delete-feedback-error" message={deleteAccountErrors?.feedback} />
            </div>

            {/* Confirmation input */}
            <div className="space-y-1">
                <Label htmlFor="delete-account-confirm" className="text-body font-semibold text-foreground-secondary">
                    Type <span className="font-bold text-foreground">delete</span> to confirm
                </Label>
                <Input
                    id="delete-account-confirm"
                    placeholder="Enter delete"
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    disabled={isLocked}
                    className="h-11 rounded-xl text-body-lg md:text-body font-normal border-border bg-card shadow-sm focus-visible:ring-1 focus-visible:ring-primary/20 focus-visible:border-primary"
                    aria-invalid={!!deleteAccountErrors?.confirmText}
                    aria-describedby={deleteAccountErrors?.confirmText ? "delete-confirm-error" : undefined}
                />
                <FormError id="delete-confirm-error" message={deleteAccountErrors?.confirmText} />
            </div>

            <FormError message={deleteAccountGlobalError} />
        </div>
    );
}
