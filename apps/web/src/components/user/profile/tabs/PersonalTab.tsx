"use client";
import { scrollToFirstError } from "@/lib/formHelpers";
import { SafeImage } from "@/components/common/SafeImage";
import { useEffect, useRef } from "react";
import { Button, Card, CheckCircle2, FormError, Input, Label, Lock, User } from "@esparex/ui";
import { PROFILE_PHOTO_ACCEPT } from "@/lib/uploads/profilePhotoUpload";
import { PersonalProfileEmailSection } from "./PersonalProfileEmailSection";
import { PersonalProfileGstSection } from "./PersonalProfileGstSection";
import { PersonalProfileBusinessSection } from "./PersonalProfileBusinessSection";
import { PersonalProfileMobileVisibilitySection } from "./PersonalProfileMobileVisibilitySection";
import { type PersonalTabProps, usePersonalForm } from './usePersonalForm';

export function PersonalTab(props: PersonalTabProps) {
    const personalFormState = usePersonalForm(props);
    const {
        user, isSaving, outcome, photoStatus, handlePhotoDelete, previewPhoto,
        photoError, fileInputRef, form, isFormDirty, submit, handlePhotoSelect,
    } = personalFormState;

    const formRef = useRef<HTMLFormElement>(null);
    const { errors, submitCount } = form.formState;
    const invalid = Object.keys(errors).length > 0;
    const saved = outcome === "saved" && !isFormDirty && !invalid;
    const retry = isFormDirty && !invalid && (outcome === "failed" || outcome === "offline");

    useEffect(() => {
        if (submitCount) scrollToFirstError(formRef, "nearest");
    }, [submitCount]);
    const actions = useRef<HTMLDivElement>(null);
    useEffect(() => {
        // Inline feedback can push Retry behind the mobile navigation.
        if (retry || saved) actions.current?.scrollIntoView?.({ block: "center", behavior: "instant" });
    }, [retry, saved]);

    const nameError = errors.name && !form.getValues("name") ? "Enter your full name." : errors.name?.message;
    const emailError = errors.email?.type === "server" ? errors.email.message : errors.email && "Enter a valid email address.";
    const businessNameError = errors.businessName?.message;
    const gstinError = errors.gstin?.type === "server" ? errors.gstin.message : errors.gstin && "Enter a valid GSTIN.";
    const formattedMobile = user?.mobile
        ? user.mobile.startsWith("+")
            ? user.mobile.length === 13 && user.mobile.startsWith("+91")
                ? `${user.mobile.slice(0, 3)} ${user.mobile.slice(3, 8)} ${user.mobile.slice(8)}`
                : user.mobile
            : user.mobile.length === 10
                ? `+91 ${user.mobile.slice(0, 5)} ${user.mobile.slice(5)}`
                : `+${user.mobile}`
        : "Not provided";

    return (
        <Card className="rounded-2xl border border-border bg-card shadow-sm w-full overflow-hidden">
            <form ref={formRef} onSubmit={submit} noValidate className="w-full space-y-4 p-4 sm:p-5">
                <fieldset disabled={isSaving} className="min-w-0 space-y-4
                    [&_input]:scroll-mt-[calc(9rem+env(safe-area-inset-top,0px))] [&_input]:scroll-mb-[calc(7.5rem+env(safe-area-inset-bottom,0px))]
                    [&_input[aria-invalid=true]]:border-destructive [&_input[aria-invalid=true]]:ring-destructive">
                    {/* Profile photo */}
                    <div className="flex items-center gap-4 pb-3 border-b border-border">
                        <div className="relative shrink-0">
                            <div className="h-16 w-16 rounded-full border border-border overflow-hidden bg-card flex items-center justify-center relative shadow-sm">
                                {previewPhoto ? (
                                    <SafeImage src={previewPhoto} alt="Profile" fill priority unoptimized className="object-cover" sizes="64px" />
                                ) : (
                                    <User className="h-8 w-8 text-foreground-subtle" />
                                )}
                            </div>
                        </div>

                        <div className="flex-1 min-w-0">
                            <h2 className="text-body font-semibold text-foreground">Profile photo</h2>
                            <div className="flex flex-wrap items-center gap-x-3">
                                <Button type="button" variant="link" onClick={() => fileInputRef.current?.click()} className="min-h-11 px-0 text-small">Upload new photo</Button>
                                {previewPhoto && (
                                    <Button type="button" variant="link" onClick={handlePhotoDelete} className="min-h-11 px-0 text-small text-destructive">Remove photo</Button>
                                )}
                            </div>
                            <p role="status" className="text-body text-foreground-secondary empty:sr-only">{photoStatus}</p>
                            <FormError message={photoError} />
                        </div>
                    </div>

                    {/* 3-Column Responsive Form Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                        <div className="flex flex-col gap-1.5 scroll-mt-[calc(6rem+env(safe-area-inset-top,0px))]">
                            <Label htmlFor="profile-name" className="text-body font-semibold text-foreground-secondary">
                                Full name <span className="text-destructive ml-0.5">*</span>
                            </Label>
                            <Input id="profile-name" aria-invalid={!!nameError} aria-describedby={nameError ? "profile-name-error" : undefined} type="text" placeholder="Enter your full name" className="h-11 text-body-lg md:text-body rounded-xl border-border bg-card px-3.5 font-normal text-foreground placeholder:text-body-lg md:placeholder:text-body placeholder:text-foreground-subtle focus-visible:ring-2 focus-visible:ring-primary" {...form.register("name")} />
                            <FormError id="profile-name-error" message={nameError} />
                        </div>

                        <div className="flex flex-col gap-1.5 scroll-mt-[calc(6rem+env(safe-area-inset-top,0px))]">
                            <Label htmlFor="profile-mobile" className="text-body font-semibold text-foreground-secondary">Mobile number</Label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-[theme(spacing[3.5])] text-foreground-subtle pointer-events-none" />
                                <Input id="profile-mobile" type="tel" value={formattedMobile} readOnly tabIndex={-1} className="h-11 text-body-lg md:text-body pl-10 pr-3.5 rounded-xl border-border bg-muted/40 text-foreground-secondary font-normal cursor-not-allowed select-none" />
                            </div>
                        </div>

                        <PersonalProfileMobileVisibilitySection control={form.control} />

                        <PersonalProfileEmailSection register={form.register} emailError={emailError} />
                        <PersonalProfileBusinessSection register={form.register} businessNameError={businessNameError} />
                        <PersonalProfileGstSection register={form.register} gstinError={gstinError} />
                    </div>
                </fieldset>
                <div ref={actions} className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
                    <div role="status" className="mr-auto flex items-center gap-2 text-body font-semibold text-success-dark dark:text-success empty:sr-only">
                        {saved && (
                            <><CheckCircle2 aria-hidden="true" className="size-5" />Profile saved</>
                        )}
                    </div>
                    {retry && (
                        <FormError className="mr-auto text-body text-destructive-dark dark:text-destructive"
                            message={outcome === "offline" ? "Check your internet connection." : "Couldn’t save. Please try again."} />
                    )}
                    {/* Let submit validate the active field. Blur between press and release can move Save in WebKit. */}
                    <Button type="submit" size="sm" disabled={isSaving || !isFormDirty}
                        onMouseDown={event => { if (event.button === 0) event.preventDefault(); }}
                        className={`h-11 rounded-xl text-body font-semibold md:w-auto md:px-6 ${saved ? "w-auto px-3" : "w-full"}`}>
                        {isSaving ? "Saving..." : retry ? "Try again" : "Save changes"}
                    </Button>
                </div>
            </form>

            <input ref={fileInputRef} type="file" id="photo-upload-input" className="hidden" accept={PROFILE_PHOTO_ACCEPT} onChange={(e) => { handlePhotoSelect(e); e.target.value = ""; }} />
        </Card>
    );
}
