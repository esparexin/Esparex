import { useState, useRef } from "react";
import { validateBusinessDocumentSelection } from "@/schemas/businessUpload.validators";
import { isImageAsset, useFilePreviewUrl } from "./useFilePreviewUrl";

interface FileUploadCardProps {
    title: string;
    description?: string;
    file: File | string | null;
    onUpload: (file: File) => void;
    onRemove: () => void;
    accept?: string;
    helperText?: string;
    error?: string;
}

export function useFileUploadCardModel({
    title,
    file,
    onUpload,
    onRemove,
    accept,
    error,
}: FileUploadCardProps) {

    const [localError, setLocalError] = useState<string | null>(null);
    const [pickerOpen, setPickerOpen] = useState(false);
    const cameraInputRef = useRef<HTMLInputElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const previewUrl = useFilePreviewUrl(file);
    const showImagePreview = isImageAsset(file) && Boolean(previewUrl);
    const effectiveError = error || localError || undefined;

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
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
            fileInputRef.current.click();
        }
    };

    const handleFileSelection = (selectedFile: File | undefined) => {
        if (!selectedFile) return;
        const validationError = validateBusinessDocumentSelection(selectedFile);
        if (validationError) {
            setLocalError(validationError);
            return;
        }
        setLocalError(null);
        onUpload(selectedFile);
    };

    return {
        title, file, onRemove, accept, setLocalError, pickerOpen, setPickerOpen, cameraInputRef,
        fileInputRef, previewUrl, showImagePreview, effectiveError, handleOpenPicker, handleCamera,
        handleGallery, handleFileSelection,
    };
}
