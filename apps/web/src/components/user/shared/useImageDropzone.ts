"use client";

import { useState, useRef, useCallback, type DragEvent } from "react";

function openFileInput(input: HTMLInputElement | null) {
    if (!input) return;
    // Re-selecting the same file must still emit change.
    input.value = "";
    input.click();
}

export function useAttachmentPicker({ disabled = false, directGallery = false } = {}) {
    const [pickerOpen, setPickerOpen] = useState(false);
    const cameraInputRef = useRef<HTMLInputElement>(null);
    const galleryInputRef = useRef<HTMLInputElement>(null);
    const handleGallery = () => openFileInput(galleryInputRef.current);
    const handleCamera = () => openFileInput(cameraInputRef.current);
    const handleOpenPicker = () => {
        if (disabled || pickerOpen) return;
        if (directGallery) handleGallery();
        else setPickerOpen(true);
    };

    return { pickerOpen, setPickerOpen, cameraInputRef, galleryInputRef, handleOpenPicker, handleGallery, handleCamera };
}

interface UseImageDropzoneOptions {
    onUpload: (files: File[]) => void;
    disabled?: boolean;
    accept?: string;
}

export function useImageDropzone({ onUpload, disabled = false }: UseImageDropzoneOptions) {
    const [isDraggingOver, setIsDraggingOver] = useState(false);

    const handleDragOver = useCallback((e: DragEvent<HTMLElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (disabled) return;
        setIsDraggingOver(true);
    }, [disabled]);

    const handleDragLeave = useCallback((e: DragEvent<HTMLElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDraggingOver(false);
    }, []);

    const handleDrop = useCallback((e: DragEvent<HTMLElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDraggingOver(false);
        if (disabled) return;

        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            const filesArray = Array.from(e.dataTransfer.files).filter((file) =>
                file.type.startsWith("image/")
            );
            if (filesArray.length > 0) {
                onUpload(filesArray);
            }
        }
    }, [disabled, onUpload]);

    return {
        isDraggingOver,
        dropzoneProps: {
            onDragOver: handleDragOver,
            onDragLeave: handleDragLeave,
            onDrop: handleDrop,
        },
    };
}
