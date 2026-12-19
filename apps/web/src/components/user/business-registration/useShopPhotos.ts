import { useState } from "react";
import { SHOP_PHOTO_LIMIT, validateBusinessImageSelection } from "@/schemas/businessUpload.validators";
import { useAttachmentPicker, useImageDropzone } from "@/components/user/shared/useImageDropzone";
import { type ShopPhotosFieldProps } from './shopPhotosFieldTypes';

export function useShopPhotos({
    formData,
    setFormData,
}: ShopPhotosFieldProps) {

    const [localError, setLocalError] = useState<string | null>(null);

    const removeShopImage = (index: number) => {
        const nextImages = [...formData.images];
        nextImages.splice(index, 1);
        setFormData({ ...formData, images: nextImages });
        setLocalError(null);
    };

    const handleShopImageUpload = (files: FileList | File[]) => {
        if (!files.length) return;
        const remainingSlots = Math.max(0, SHOP_PHOTO_LIMIT - formData.images.length);
        const nextFiles = Array.from(files).slice(0, remainingSlots);

        if (nextFiles.length === 0) {
            setLocalError(`You already added the maximum ${SHOP_PHOTO_LIMIT} shop photos.`);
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

    const picker = useAttachmentPicker();

    return {
        formData, localError, ...picker,
        removeShopImage, handleShopImageUpload, isDraggingOver, dropzoneProps,
    };
}
