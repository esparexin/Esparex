import { useAttachmentPicker } from "@/components/user/shared/useImageDropzone";
import { useState } from "react";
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

    const previewUrl = useFilePreviewUrl(file);
    const showImagePreview = isImageAsset(file) && Boolean(previewUrl);
    const effectiveError = error || localError || undefined;

    const picker = useAttachmentPicker();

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
        title, file, onRemove, accept, setLocalError, ...picker, previewUrl, showImagePreview, effectiveError, handleFileSelection,
    };
}
