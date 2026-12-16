import { useState, useRef } from "react";
import { validateBusinessImageSelection } from "@/schemas/businessUpload.validators";
import { useImageDropzone } from "@/components/user/shared/useImageDropzone";
import { type ShopPhotosFieldProps } from './shopPhotosFieldTypes';

export function useShopPhotos({
    formData,
    setFormData,
}: ShopPhotosFieldProps) {

    const [localError, setLocalError] = useState<string | null>(null);
    const [pickerOpen, setPickerOpen] = useState(false);
    const cameraInputRef = useRef<HTMLInputElement>(null);
    const galleryInputRef = useRef<HTMLInputElement>(null);

    const removeShopImage = (index: number) => {
        const nextImages = [...formData.images];
        nextImages.splice(index, 1);
        setFormData({ ...formData, images: nextImages });
        setLocalError(null);
    };

    const handleShopImageUpload = (files: FileList | File[]) => {
        const remainingSlots = Math.max(0, 5 - formData.images.length);
        const nextFiles = Array.from(files).slice(0, remainingSlots);

        if (nextFiles.length === 0) {
            setLocalError("You already added the maximum 5 shop photos.");
            return;
        }

        const validFiles: File[] = [];
        let firstValidationError: string | null = null;

        for (const file of nextFiles) {
            const validationError = validateBusinessImageSelection(file);
            if (validationError) {
                firstValidationError = validationError;
                continue;
            }
            validFiles.push(file);
        }

        if (validFiles.length === 0) {
            setLocalError(firstValidationError || "Unable to add these files.");
            return;
        }

        setFormData({
            ...formData,
            images: [...formData.images, ...validFiles],
        });
        setLocalError(null);
    };

    const { isDraggingOver, dropzoneProps } = useImageDropzone({
        onUpload: handleShopImageUpload,
    });

    const handleOpenPicker = () => {
        if (pickerOpen) return;
        setPickerOpen(true);
    };

    const handleCamera = () => {
        if (cameraInputRef.current) {
            cameraInputRef.current.value = "";
            cameraInputRef.current.click();
        }
    };

    const handleGallery = () => {
        if (galleryInputRef.current) {
            galleryInputRef.current.value = "";
            galleryInputRef.current.click();
        }
    };

    return {
        formData, localError, pickerOpen, setPickerOpen, cameraInputRef, galleryInputRef,
        removeShopImage, handleShopImageUpload, isDraggingOver, dropzoneProps, handleOpenPicker,
        handleCamera, handleGallery,
    };
}
