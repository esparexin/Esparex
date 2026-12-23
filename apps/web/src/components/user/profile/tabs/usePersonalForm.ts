"use client";
import { useState, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { personalProfileSchema, type PersonalProfileValues, MOBILE_VISIBILITY } from "@esparex/contracts";
import { updateProfile } from "@/lib/api/user/users";
import { isValidUser } from "@/context/auth/authHelpers";
import { toSafeImageSrc } from "@/lib/image/imageUrl";
import { isAllowedProfilePhotoType, PROFILE_PHOTO_ALLOWED_LABEL, PROFILE_PHOTO_MAX_BYTES } from "@/lib/uploads/profilePhotoUpload";
import { useUnsavedChangesGuard } from "@/hooks/useUnsavedChangesGuard";
import type { User as UserType } from "@esparex/contracts";
import type { ProfileUser } from "../types";

export interface PersonalTabProps {
    user: ProfileUser | null;
    onUpdateUser: (userData: UserType) => void;
    onDirtyChange?: (isDirty: boolean) => void;
}

export function usePersonalForm({ user, onUpdateUser, onDirtyChange }: PersonalTabProps) {

    const safeProfilePhoto = toSafeImageSrc(user?.profilePhoto, "");

    const [isSaving, setIsSaving] = useState(false);
    const saving = useRef(false);
    const [outcome, setOutcome] = useState<"saved" | "failed" | null>(null);

    const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
    useEffect(() => () => {
        if (photo) URL.revokeObjectURL(photo.url);
    }, [photo]);
    const [isPhotoRemoved, setIsPhotoRemoved] = useState(false);
    const [photoError, setPhotoError] = useState<string | undefined>(undefined);

    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleTriggerUpload = () => fileInputRef.current?.click();

    const form = useForm<PersonalProfileValues>({
        resolver: zodResolver(personalProfileSchema),
        defaultValues: {
            name: user?.name || "",
            email: user?.email || "",
            businessName: user?.businessName || "",
            gstin: user?.gstin || "",
            mobileVisibility: user?.mobileVisibility === MOBILE_VISIBILITY.ON_REQUEST
                ? "on_request" : user?.mobileVisibility ?? MOBILE_VISIBILITY.SHOW,
        },
    });

    const isFormDirty = form.formState.isDirty || photo !== null || isPhotoRemoved;

    useUnsavedChangesGuard({
        isDirty: isFormDirty,
        message: "You have unsaved profile changes. Are you sure you want to leave?",
    });

    useEffect(() => {
        onDirtyChange?.(isFormDirty);
    }, [isFormDirty, onDirtyChange]);

    const onSubmit = async (data: PersonalProfileValues) => {
        if (saving.current || !isFormDirty || !user) return;
        // Business names are managed by business registration, not PATCH users/me.
        if ((data.businessName ?? "") !== (user.businessName ?? "")) {
            form.setError("businessName", {
                message: "Restore the original value to save this profile. Change your business name under Business.",
            }, { shouldFocus: true });
            return;
        }
        saving.current = true;
        setIsSaving(true);
        setOutcome(null);

        try {
            const formData = new FormData();
            formData.append("name", data.name);
            formData.append("email", data.email || "");
            formData.append("gstin", data.gstin || "");
            formData.append("mobileVisibility", data.mobileVisibility === "on_request"
                ? MOBILE_VISIBILITY.ON_REQUEST : data.mobileVisibility);

            if (photo) {
                formData.append("profilePhoto", photo.file);
            } else if (isPhotoRemoved) {
                formData.append("removePhoto", "true");
                formData.append("profilePhoto", "");
            }

            const updated = await updateProfile(formData, { silent: true });
            if (!isValidUser(updated) || updated.id !== user.id || typeof updated.isPhoneVerified !== "boolean"
                || updated.name?.trim() !== data.name.trim()
                || (photo && !updated.profilePhoto) || (isPhotoRemoved && updated.profilePhoto)) {
                setOutcome("failed");
                return;
            }
            onUpdateUser(updated);
            setPhoto(null);
            setIsPhotoRemoved(false);
            form.reset(data);
            setOutcome("saved");
        } catch {
            setOutcome("failed");
        } finally {
            saving.current = false;
            setIsSaving(false);
        }
    };

    const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || saving.current) return;
        setOutcome(null);

        if (!isAllowedProfilePhotoType(file.type)) {
            setPhotoError(`Unsupported image format. Use ${PROFILE_PHOTO_ALLOWED_LABEL}.`);
            return;
        }

        if (file.size > PROFILE_PHOTO_MAX_BYTES) {
            setPhotoError(`Choose an image up to ${PROFILE_PHOTO_MAX_BYTES / (1024 * 1024)} MB.`);
            return;
        }

        setPhoto({ file, url: URL.createObjectURL(file) });
        setIsPhotoRemoved(false);
        setPhotoError(undefined);
    };

    const handlePhotoDelete = () => {
        setPhoto(null);
        setIsPhotoRemoved(Boolean(safeProfilePhoto));
        setPhotoError(undefined);
        setOutcome(null);
    };

    const photoStatus = photo
        ? "Photo selected. Save changes to upload it."
        : isPhotoRemoved ? "Save changes to remove your photo." : undefined;

    return {
        user, isSaving, outcome, photoStatus, handlePhotoDelete,
        previewPhoto: isPhotoRemoved ? null : photo?.url ?? safeProfilePhoto,
        photoError, fileInputRef, handleTriggerUpload, form, isFormDirty, onSubmit, handlePhotoSelect,
    };
}
