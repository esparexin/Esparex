"use client";
import { SafeImage } from "@/components/common/SafeImage";
import { Button, Card, CardContent } from "@esparex/ui";
import { FormError } from "@esparex/ui";
import { Label } from "@esparex/ui";
import { Input } from "@esparex/ui";
import { User, Camera, Trash2, Lock } from "@esparex/ui";
import { notify } from "@/lib/feedback";
import { PROFILE_PHOTO_ACCEPT } from "@/lib/uploads/profilePhotoUpload";
import { PersonalProfileEmailSection } from "./PersonalProfileEmailSection";
import { PersonalProfileGstSection } from "./PersonalProfileGstSection";
import { PersonalProfileBusinessSection } from "./PersonalProfileBusinessSection";
import { PersonalProfileMobileVisibilitySection } from "./PersonalProfileMobileVisibilitySection";
import { type PersonalTabProps, usePersonalForm } from './usePersonalForm';

export function PersonalTab(props: PersonalTabProps) {
    const personalFormState = usePersonalForm(props);
    const {
        user, isSaving, globalError, setGlobalError, setSelectedPhotoFile, previewPhoto,
        setPreviewPhoto, setIsPhotoRemoved, photoError, setPhotoError, fileInputRef,
        handleTriggerUpload, form, isFormDirty, onSubmit, handlePhotoSelect,
    } = personalFormState;

    const handlePhotoDelete = () => {
        setPreviewPhoto(null);
        setSelectedPhotoFile(null);
        setIsPhotoRemoved(true);
        setPhotoError(undefined);
        setGlobalError(null);
        notify.success("Photo marked for removal. Click 'Save changes' to apply.");
    };

    const nameError = form.formState.errors.name?.message;
    const emailError = form.formState.errors.email?.message;
    const businessNameError = form.formState.errors.businessName?.message;
    const gstinError = form.formState.errors.gstin?.message;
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
            <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="w-full">
                <CardContent className="p-4 sm:p-5 pb-24 md:pb-5 space-y-4">
                    {/* Profile Photo Header with Hover Action Overlay */}
                    <div className="flex items-center gap-4 pb-3 border-b border-border">
                        <div className="relative group shrink-0">
                            <div className="h-16 w-16 rounded-full border border-border overflow-hidden bg-card flex items-center justify-center relative shadow-sm">
                                {previewPhoto ? (
                                    <SafeImage src={previewPhoto} alt="Profile" fill priority unoptimized className="object-cover" sizes="64px" />
                                ) : (
                                    <User className="h-8 w-8 text-foreground-subtle" />
                                )}
                            </div>
                            <div className="absolute inset-0 rounded-full bg-black/60 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                <button type="button" onClick={handleTriggerUpload} className="h-7 w-7 rounded-full bg-white/90 hover:bg-white text-foreground flex items-center justify-center transition-transform hover:scale-105 shadow-sm" title="Upload photo" aria-label="Upload photo">
                                    <Camera className="size-[theme(spacing[3.5])]" />
                                </button>
                                {previewPhoto && (
                                    <Button type="button" variant="destructive" size="icon" onClick={handlePhotoDelete} className="h-7 w-7 rounded-full shadow-sm" title="Remove photo" aria-label="Remove photo">
                                        <Trash2 className="size-[theme(spacing[3.5])]" />
                                    </Button>
                                )}
                            </div>
                        </div>

                        <div className="flex-1 min-w-0">
                            <h4 className="text-body font-semibold text-foreground tracking-tight">Profile photo</h4>
                            <div className="flex items-center gap-2 mt-1">
                                <button type="button" onClick={handleTriggerUpload} className="text-caption font-semibold text-primary hover:underline cursor-pointer">Upload new photo</button>
                                {previewPhoto && (
                                    <>
                                        <span className="text-caption text-muted-foreground">•</span>
                                        <button type="button" onClick={handlePhotoDelete} className="text-caption font-semibold text-destructive hover:underline cursor-pointer">Remove</button>
                                    </>
                                )}
                            </div>
                            <FormError message={photoError} />
                        </div>
                    </div>

                    {/* 3-Column Responsive Form Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                        <div className="flex flex-col gap-1.5 scroll-mt-[calc(6rem+env(safe-area-inset-top,0px))]">
                            <Label htmlFor="profile-name" className="text-body font-semibold text-foreground-secondary">
                                Full name <span className="text-destructive ml-0.5">*</span>
                            </Label>
                            <Input id="profile-name" type="text" placeholder="Enter your full name" className="h-11 text-body-lg md:text-body rounded-xl border-border bg-card px-3.5 font-normal text-foreground placeholder:text-body-lg md:placeholder:text-body placeholder:text-foreground-subtle focus-visible:ring-2 focus-visible:ring-primary scroll-mt-[calc(7.5rem+env(safe-area-inset-top,0px))]" {...form.register("name")} />
                            <FormError message={nameError} />
                        </div>

                        <div className="flex flex-col gap-1.5 scroll-mt-[calc(6rem+env(safe-area-inset-top,0px))]">
                            <Label htmlFor="profile-mobile" className="text-body font-semibold text-foreground-secondary">Mobile number</Label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-[theme(spacing[3.5])] text-foreground-subtle pointer-events-none" />
                                <Input id="profile-mobile" type="tel" value={formattedMobile} readOnly tabIndex={-1} className="h-11 text-body-lg md:text-body pl-10 pr-3.5 rounded-xl border-border bg-muted/40 text-foreground-secondary font-normal cursor-not-allowed select-none scroll-mt-[calc(7.5rem+env(safe-area-inset-top,0px))]" />
                            </div>
                        </div>

                        <PersonalProfileMobileVisibilitySection control={form.control} />

                        <PersonalProfileEmailSection register={form.register} emailError={emailError} />
                        <PersonalProfileBusinessSection register={form.register} businessNameError={businessNameError} />
                        <PersonalProfileGstSection register={form.register} gstinError={gstinError} />
                    </div>

                    <FormError message={globalError} />

                    {/* Responsive Save CTA: Sticky bottom above mobile nav on mobile, in-flow at card bottom on desktop */}
                    <div className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] left-0 right-0 z-30 p-3 bg-background/95 backdrop-blur-md border-t border-border shadow-md md:static md:bottom-auto md:z-auto md:p-0 md:bg-transparent md:border-t md:border-border md:shadow-none md:pt-4 flex items-center justify-end">
                        <Button type="submit" size="sm" disabled={isSaving || !isFormDirty} className="w-full md:w-auto h-11 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-body px-6 rounded-xl transition-all shadow-sm active:scale-[0.98] flex items-center justify-center shrink-0">
                            {isSaving ? "Saving..." : "Save changes"}
                        </Button>
                    </div>
                </CardContent>
            </form>

            <input ref={fileInputRef} type="file" id="photo-upload-input" className="hidden" accept={PROFILE_PHOTO_ACCEPT} onChange={(e) => { handlePhotoSelect(e); e.target.value = ""; }} />
        </Card>
    );
}
