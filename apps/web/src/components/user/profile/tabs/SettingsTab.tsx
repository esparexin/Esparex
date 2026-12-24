"use client";
import { useId, useRef } from "react";
import { Controller } from "react-hook-form";
import { AlertTriangle, BellRing, Button, CheckCircle2, FormError, Switch, Trash2 } from "@esparex/ui";
import { useSettingsTabModel } from "./useSettingsTabModel";

export function SettingsTab(...args: Parameters<typeof useSettingsTabModel>) {
    const { setShowDeleteDialog, form, save, handleToggle } = useSettingsTabModel(...args);
    const titleId = useId();
    const feedbackId = useId();
    const toggle = useRef<HTMLButtonElement>(null);
    const saving = save.status === "saving";

    return (
        <div className="space-y-4">
            <div className="rounded-2xl border border-border bg-card shadow-sm divide-y divide-border/60 overflow-hidden">
                <section aria-labelledby={titleId} className="p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex items-start gap-3.5 min-w-0">
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
                                <BellRing aria-hidden="true" className="size-[18px]" />
                            </div>
                            <div className="space-y-0.5 min-w-0">
                                <p id={titleId} className="font-semibold text-body text-foreground">Notification Settings</p>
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

                <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-destructive/[0.02]">
                    <div className="flex items-start gap-3.5 min-w-0">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-destructive/10 text-destructive shrink-0 mt-0.5">
                            <Trash2 className="h-[18px] w-[18px]" />
                        </div>
                        <div className="space-y-0.5 min-w-0">
                            <p className="font-semibold text-body text-destructive">Delete Account</p>
                            <p className="text-caption text-muted-foreground leading-relaxed">
                                Permanently remove your account and all listings.
                            </p>
                        </div>
                    </div>

                    <Button
                        type="button"
                        variant="destructive"
                        onClick={() => setShowDeleteDialog(true)}
                        className="h-10 gap-2 font-semibold text-body px-4 rounded-xl shrink-0 w-full sm:w-auto cursor-pointer"
                    >
                        <AlertTriangle className="h-4 w-4" />
                        <span>Delete Account</span>
                    </Button>
                </div>
            </div>
        </div>
    );
}
