"use client";
import { useState, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { personalProfileSchema, type PersonalProfileValues, MOBILE_VISIBILITY } from "@esparex/contracts";
import { updateProfile } from "@/lib/api/user/users";
import { notify } from "@/lib/feedback";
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

    const safeProfilePhoto = toSafeImageSrc(user?.profilePhoto || null, "");

    const [isSaving, setIsSaving] = useState(false);
    const [globalError, setGlobalError] = useState<string | null>(null);

    const [selectedPhotoFile, setSelectedPhotoFile] = useState<File | null>(null);
    const [previewPhoto, setPreviewPhoto] = useState<string | null>(safeProfilePhoto);
    const [isPhotoRemoved, setIsPhotoRemoved] = useState(false);
    const [photoError, setPhotoError] = useState<string | undefined>(undefined);

    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleTriggerUpload = () => {
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
            fileInputRef.current.click();
        }
    };

    const form = useForm<PersonalProfileValues>({
        resolver: zodResolver(personalProfileSchema),
        defaultValues: {
            name: user?.name || "",
            email: user?.email || "",
            businessName: user?.businessName || "",
            gstin: user?.gstin || "",
            mobileVisibility: (user?.mobileVisibility as 'show' | 'hide' | 'on_request') || MOBILE_VISIBILITY.SHOW,
        },
    });

    const isFormDirty = form.formState.isDirty || selectedPhotoFile !== null || isPhotoRemoved;

    useUnsavedChangesGuard({
        isDirty: isFormDirty,
        message: "You have unsaved profile changes. Are you sure you want to leave?",
    });

    useEffect(() => {
        onDirtyChange?.(isFormDirty);
    }, [isFormDirty, onDirtyChange]);

    const onSubmit = async (data: PersonalProfileValues) => {
        setIsSaving(true);
        setGlobalError(null);

        try {
            const formData = new FormData();
            formData.append("name", data.name);
            formData.append("email", data.email || "");
            formData.append("businessName", data.businessName || "");
            formData.append("gstin", data.gstin || "");
            formData.append("mobileVisibility", data.mobileVisibility);

            if (selectedPhotoFile) {
                formData.append("profilePhoto", selectedPhotoFile);
            } else if (isPhotoRemoved) {
                formData.append("removePhoto", "true");
                formData.append("profilePhoto", "");
            }

            const updated = await updateProfile(formData);
            if (updated) {
                onUpdateUser(updated);
            }
            setSelectedPhotoFile(null);
            setIsPhotoRemoved(false);
            form.reset(data);
            onDirtyChange?.(false);
            notify.success("Profile updated successfully");
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "Failed to update profile";
            setGlobalError(msg);
            notify.error(msg);
        } finally {
            setIsSaving(false);
        }
    };

    const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!isAllowedProfilePhotoType(file.type)) {
            setPhotoError(`Unsupported image format. Use ${PROFILE_PHOTO_ALLOWED_LABEL}.`);
            return;
        }

        if (file.size > PROFILE_PHOTO_MAX_BYTES) {
            setPhotoError("Image size must be less than 5MB.");
            return;
        }

        setSelectedPhotoFile(file);
        setIsPhotoRemoved(false);
        setPhotoError(undefined);
        setGlobalError(null);

        const reader = new FileReader();
        reader.onloadend = () => {
            setPreviewPhoto(reader.result as string);
            notify.success("Photo selected! Click 'Save changes' to upload.");
        };
        reader.readAsDataURL(file);
    };

    return {
        user, isSaving, globalError, setGlobalError, setSelectedPhotoFile, previewPhoto,
        setPreviewPhoto, setIsPhotoRemoved, photoError, setPhotoError, fileInputRef,
        handleTriggerUpload, form, isFormDirty, onSubmit, handlePhotoSelect,
    };
}
