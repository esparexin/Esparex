"use client";
import { Badge, Input, Loader2, X } from "@esparex/ui";
import { type BroadcastComposerProps } from './broadcastComposerSupport';

export function renderBroadcastRecipients(props: BroadcastComposerProps) {
    const {
        recipientQuery, setRecipientQuery, recipientResults, recipientSearchLoading,
        recipientSearchError, selectedUsers, addRecipient, removeRecipient,
    } = props;
    return (
        <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-3">
            <div>
                <label className="mb-1 block text-tiny font-bold uppercase tracking-wider text-foreground-tertiary">
                    Search Recipients
                </label>
                <Input
                    type="text"
                    placeholder="Search by name, email, or mobile..."
                    value={recipientQuery}
                    onChange={(event) => setRecipientQuery(event.target.value)}
                />
                <p className="mt-1 text-tiny text-foreground-subtle">
                    Select one or more active users. Search starts after 2 characters.
                </p>
            </div>

            {selectedUsers.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                    {selectedUsers.map((user) => (
                        <Badge
                            key={user.id}
                            variant="outline"
                            className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-caption font-medium text-primary"
                        >
                            <span>{user.label}</span>
                            <button
                                type="button"
                                onClick={() => removeRecipient(user.id)}
                                className="hover:text-destructive cursor-pointer"
                                title="Remove recipient"
                                aria-label={`Remove recipient ${user.label}`}
                            >
                                <X size={12} />
                            </button>
                        </Badge>
                    ))}
                </div>
            ) : null}

            {recipientSearchError ? (
                <div className="text-caption text-destructive">{recipientSearchError}</div>
            ) : null}

            {recipientSearchLoading ? (
                <div className="flex items-center gap-2 text-caption text-foreground-tertiary">
                    <Loader2 size={14} className="animate-spin" />
                    Searching users...
                </div>
            ) : null}

            {!recipientSearchLoading && recipientResults.length > 0 ? (
                <div className="max-h-56 overflow-y-auto rounded-lg border border-border bg-card">
                    {recipientResults.map((user) => (
                        <button
                            key={user.id}
                            type="button"
                            onClick={() => addRecipient(user)}
                            className="flex w-full items-start justify-between gap-3 border-b border-border/60 px-3 py-2 text-left last:border-b-0 hover:bg-muted/40 cursor-pointer"
                        >
                            <div className="min-w-0">
                                <div className="truncate text-body font-medium text-foreground">{user.label}</div>
                                <div className="truncate text-caption text-foreground-tertiary">
                                    {user.email || user.mobile || user.id}
                                </div>
                            </div>
                            <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-tiny font-semibold uppercase tracking-wide text-foreground-tertiary">
                                Add
                            </span>
                        </button>
                    ))}
                </div>
            ) : null}
        </div>
    );
}
