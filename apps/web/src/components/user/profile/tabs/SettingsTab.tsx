"use client";
import { useId, useRef } from "react";
import { Controller } from "react-hook-form";
import { BellRing, Button, CheckCircle2, FormError, Switch, Trash2 } from "@esparex/ui";
import { useSettingsTabModel } from "./useSettingsTabModel";

export function SettingsTab(...args: Parameters<typeof useSettingsTabModel>) {
    const { setShowDeleteDialog, form, save, handleToggle } = useSettingsTabModel(...args);
    const titleId = useId();
    const feedbackId = useId();
    const toggle = useRef<HTMLButtonElement>(null);
    const saving = save.status === "saving";

    return (
        <div className="space-y-4">
            <div className="divide-y divide-border">
                <section aria-labelledby={titleId} className="py-4">
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex items-start gap-3.5 min-w-0">
                            <div className="pt-0.5 text-foreground-secondary shrink-0">
                                <BellRing aria-hidden="true" className="size-[18px]" />
                            </div>
                            <div className="space-y-0.5 min-w-0">
                                <p id={titleId} className="font-semibold text-body-lg text-foreground">Notification Settings</p>
                                <p className="text-caption text-muted-foreground leading-relaxed">
                                    Real-time push and email alerts for messages and ad updates.
                                </p>
                            </div>
                        </div>
                        <Controller name="enabled" control={form.control} render={({ field }) => (
                            <Switch ref={toggle} aria-labelledby={titleId} aria-busy={saving} aria-disabled={saving}
                                aria-describedby={save.status === "failed" ? feedbackId : undefined}
                                checked={field.value} onCheckedChange={handleToggle}
                                className="relative shrink-0 after:absolute after:-inset-y-3 after:inset-x-0 aria-disabled:opacity-60 data-[state=unchecked]:border-foreground-subtle" />
                        )} />
                    </div>
                    <div role="status" className="mt-3 flex items-start gap-2 text-body font-semibold text-foreground empty:sr-only">
                        {saving && "Saving…"}
                        {save.status === "saved" && (
                            <><CheckCircle2 aria-hidden="true" className="size-5 shrink-0 text-success-dark dark:text-success" />{save.message}</>
                        )}
                    </div>
                    {save.status === "failed" && (
                        <div className="mt-3 flex items-center justify-between gap-3">
                            <FormError id={feedbackId} className="mt-0 text-foreground"
                                message={save.requested ? "Couldn’t turn on notifications." : "Couldn’t turn off notifications."} />
                            <Button type="button" className="min-h-11 shrink-0" onClick={() => {
                                toggle.current?.focus({ preventScroll: true });
                                void handleToggle(save.requested);
                            }}>Try again</Button>
                        </div>
                    )}
                </section>

                <div className="py-4">
                    <Button type="button" variant="ghost" aria-describedby="delete-account-description"
                        onClick={() => setShowDeleteDialog(true)}
                        className="min-h-11 gap-3 px-0 text-body font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive">
                        <Trash2 aria-hidden="true" className="size-5" />
                        Delete Account
                    </Button>
                    <p id="delete-account-description" className="pl-8 text-small text-foreground-secondary">
                        Permanently remove your account and all listings.
                    </p>
                </div>
            </div>
        </div>
    );
}
