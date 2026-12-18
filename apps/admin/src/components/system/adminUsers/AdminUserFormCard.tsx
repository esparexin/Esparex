"use client";
import { Controller } from "react-hook-form";
import { Button } from "@esparex/ui";
import { USER_STATUS, Role } from "@esparex/contracts";
import type { AdminStatus, AdminRole } from "@/components/system/adminUsers/adminUsers";
import { AdminPermissionScopeSelector } from "./AdminPermissionScopeSelector";
import { useAdminUserFormCardModel } from './useAdminUserFormCardModel';

const ROLE_OPTIONS: AdminRole[] = [Role.MODERATOR, Role.ADMIN, Role.SUPER_ADMIN];

const STATUS_OPTIONS: AdminStatus[] = [
    USER_STATUS.LIVE,
    USER_STATUS.INACTIVE,
    USER_STATUS.SUSPENDED,
    USER_STATUS.BANNED,
];

function FieldError({ message }: { message?: string }) {
    if (!message) return null;
    return <p className="mt-1 text-caption text-destructive">{message}</p>;
}

export function AdminUserFormCard(...args: Parameters<typeof useAdminUserFormCardModel>) {
    const adminUserFormCardModelState = useAdminUserFormCardModel(...args);
    const {
        title, submitLabel, secondaryLabel, SubmitIcon, SecondaryIcon, isSubmitting, onSecondary, mode,
        normalizedValues, register, control, reset, errors, inputClassName, onValidSubmit,
    } = adminUserFormCardModelState;

    return (
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            {title ? <h2 className="mb-3 text-body-lg font-semibold text-foreground">{title}</h2> : null}

            <form onSubmit={(event) => void onValidSubmit(event)} noValidate>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
                    <div>
                        <input {...register("firstName")} className={inputClassName} placeholder="First name" />
                        <FieldError message={errors.firstName?.message} />
                    </div>

                    <div>
                        <input {...register("lastName")} className={inputClassName} placeholder="Last name" />
                        <FieldError message={errors.lastName?.message} />
                    </div>

                    <div>
                        <input {...register("email")} className={inputClassName} placeholder="Admin email address" type="email" autoComplete="email" />
                        <FieldError message={errors.email?.message} />
                    </div>

                    {mode === "create" && (
                        <div>
                            <input {...register("password")} className={inputClassName} placeholder="Set initial password" type="password" autoComplete="new-password" />
                            <FieldError message={"password" in errors ? errors.password?.message : undefined} />
                        </div>
                    )}

                    <div>
                        <select {...register("role")} className={inputClassName}>
                            {ROLE_OPTIONS.map((r) => (
                                <option key={r} value={r}>{r}</option>
                            ))}
                        </select>
                        <FieldError message={errors.role?.message} />
                    </div>

                    {mode === "edit" && (
                        <div>
                            <select {...register("status")} className={inputClassName}>
                                {STATUS_OPTIONS.map((s) => (
                                    <option key={s} value={s}>{s}</option>
                                ))}
                            </select>
                            <FieldError message={"status" in errors ? errors.status?.message : undefined} />
                        </div>
                    )}

                    <div className="md:col-span-5">
                        <Controller
                            control={control}
                            name="permissionsText"
                            render={({ field }) => (
                                <AdminPermissionScopeSelector
                                    value={field.value || ""}
                                    onChange={field.onChange}
                                    error={errors.permissionsText?.message}
                                />
                            )}
                        />
                    </div>
                </div>

                <div className="mt-4 flex items-center gap-2">
                    <Button type="submit" variant="primary" disabled={isSubmitting}>
                        <SubmitIcon size={14} /> {submitLabel}
                    </Button>
                    <Button type="button" variant="outline" onClick={() => { reset(normalizedValues); onSecondary(); }}>
                        <SecondaryIcon size={14} /> {secondaryLabel}
                    </Button>
                </div>
            </form>
        </div>
    );
}
