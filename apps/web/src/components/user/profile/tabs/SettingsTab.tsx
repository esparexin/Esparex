"use client";
import { useId } from "react";
import { Controller } from "react-hook-form";
import { AlertTriangle, BellRing, Trash2 } from "@esparex/ui";
import { Button } from "@esparex/ui";
import { FormError } from "@esparex/ui";
import { Switch } from "@esparex/ui";
import { type SettingRowProps, useSettingsTabModel } from './useSettingsTabModel';

function SettingRow({ icon, title, description, checked, onCheckedChange }: SettingRowProps) {
    const titleId = useId();
    return (
        <div className="flex items-center justify-between gap-4 p-4 sm:p-5">
            <div className="flex items-start gap-3.5 min-w-0">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0 mt-0.5">
                    {icon}
                </div>
                <div className="space-y-0.5 min-w-0">
                    <p id={titleId} className="font-semibold text-body text-foreground">{title}</p>
                    {description && (
                        <p className="text-caption text-muted-foreground leading-relaxed">{description}</p>
                    )}
                </div>
            </div>
            <Switch aria-labelledby={titleId} checked={checked} onCheckedChange={onCheckedChange} className="shrink-0" />
        </div>
    );
}

export function SettingsTab(...args: Parameters<typeof useSettingsTabModel>) {
    const settingsTabModelState = useSettingsTabModel(...args);
    const { setShowDeleteDialog, globalError, form, handleToggle } = settingsTabModelState;

    return (
        <div className="space-y-4">
            <div className="rounded-2xl border border-border bg-card shadow-sm divide-y divide-border/60 overflow-hidden">
                <Controller
                    name="enabled"
                    control={form.control}
                    render={({ field }) => (
                        <SettingRow
                            icon={<BellRing className="h-[18px] w-[18px]" />}
                            title="Notification Settings"
                            description="Real-time push and email alerts for messages and ad updates."
                            checked={field.value}
                            onCheckedChange={(checked) => handleToggle("enabled", checked)}
                        />
                    )}
                />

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

            {globalError && (
                <div className="pt-1">
                    <FormError message={globalError} />
                </div>
            )}
        </div>
    );
}
