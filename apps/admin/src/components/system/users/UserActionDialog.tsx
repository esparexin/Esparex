"use client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@esparex/ui";
import { useEffect, useState } from "react";
import { getUserDisplayName, type ManagedUser, type UserActionType } from "@/components/system/users/userManagement";
import { ACTION_PRESENTATION } from './userActionPresentation';

interface UserActionDialogProps {
    open: boolean;
    user: ManagedUser | null;
    actionType: UserActionType;
    isSubmitting: boolean;
    onClose: () => void;
    onConfirm: (reason: string) => Promise<void> | void;
}

export function UserActionDialog({
    open,
    user,
    actionType,
    isSubmitting,
    onClose,
    onConfirm,
}: UserActionDialogProps) {
    const [reason, setReason] = useState("");

    useEffect(() => {
        if (open) {
            void (async () => { setReason(""); })();
        }
    }, [open, actionType, user?.id]);

    if (!user) {
        return null;
    }

    const presentation = ACTION_PRESENTATION[actionType];
    const Icon = presentation.icon;
    const canSubmit = !presentation.requiresReason || Boolean(reason.trim());

    return (
        <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen && !isSubmitting) onClose(); }}>
            <DialogContent className="max-w-md overflow-hidden rounded-2xl p-0">
                <DialogHeader className={`border-b p-6 ${presentation.headerClassName}`}>
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/60">
                            <Icon size={20} />
                        </div>
                        <div>
                            <DialogTitle className="text-body-lg font-bold text-foreground">
                                {presentation.title}
                            </DialogTitle>
                            <DialogDescription className="mt-0.5 text-caption text-foreground-secondary">
                                {presentation.description}{" "}
                                <span className="font-semibold text-foreground">
                                    {getUserDisplayName(user)}
                                </span>.
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                <div className="space-y-4 p-6">
                    <div className="rounded-lg border border-border bg-muted/30 p-3 text-caption text-foreground-secondary">
                        {presentation.helper}
                    </div>

                    {presentation.requiresReason ? (
                        <div>
                            <label className="mb-2 block text-body font-semibold text-foreground-secondary">
                                Reason for Action <span className="text-destructive">*</span>
                            </label>
                            <textarea
                                className="min-h-[100px] w-full rounded-lg border border-input bg-background p-3 text-body-lg md:text-body text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                placeholder="Explain why this account is being actioned to maintain the audit log..."
                                value={reason}
                                onChange={(event) => setReason(event.target.value)}
                                disabled={isSubmitting}
                            />
                        </div>
                    ) : null}

                    <p className="text-body text-foreground-tertiary">
                        Are you sure you wish to proceed? This will be logged permanently in the
                        system audit trail.
                    </p>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={onClose}
                            className="flex-1 rounded-lg bg-muted px-4 py-2 font-bold text-foreground-secondary transition-colors hover:bg-muted/80 cursor-pointer"
                            disabled={isSubmitting}
                        >
                            Cancel
                        </button>
                        <button
                            onClick={() => void onConfirm(reason.trim())}
                            disabled={isSubmitting || !canSubmit}
                            className={`flex-1 rounded-lg px-4 py-2 font-bold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer ${presentation.actionClassName}`}
                        >
                            {isSubmitting ? presentation.submittingLabel : presentation.confirmLabel}
                        </button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
