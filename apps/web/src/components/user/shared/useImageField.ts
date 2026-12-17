"use client";
import { useState, useRef, useCallback } from "react";
import { useImageDropzone } from "./useImageDropzone";
import { useIsMobileDevice } from "@/hooks/useMobile";
import { type ListingImagesFieldProps } from './listingImagesFieldTypes';

export function useImageField({
    images,
    onUpload,
    onRemove,
    onSetMain,
    onReorder,
    firstImageBadgeLabel = "Cover Photo",
    error,
    helperText,
    disabled = false,
}: ListingImagesFieldProps) {

    const [pickerOpen, setPickerOpen] = useState(false);
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
    const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);

    const cameraInputRef = useRef<HTMLInputElement>(null);
    const galleryInputRef = useRef<HTMLInputElement>(null);
    // responsive-exception: device-capability branching for camera/gallery picker (dynamic behavior).
    const isMobileDevice = useIsMobileDevice();

    const { isDraggingOver, dropzoneProps } = useImageDropzone({ onUpload, disabled });

    const handleOpenPicker = () => {
        if (disabled || pickerOpen) return;
        if (isMobileDevice) {
            setPickerOpen(true);
        } else {
            if (galleryInputRef.current) {
                galleryInputRef.current.value = "";
                galleryInputRef.current.click();
            }
        }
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

    const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>, targetIndex: number) => {
        e.preventDefault();
        e.stopPropagation();
        if (onReorder && draggedIndex !== null && draggedIndex !== targetIndex) {
            onReorder(draggedIndex, targetIndex);
        }
        setDraggedIndex(null);
        setDropTargetIndex(null);
    }, [draggedIndex, onReorder]);

    return {
        images, onUpload, onRemove, onSetMain, onReorder, firstImageBadgeLabel, error, helperText,
        disabled, pickerOpen, setPickerOpen, draggedIndex, setDraggedIndex, dropTargetIndex,
        setDropTargetIndex, cameraInputRef, galleryInputRef, isDraggingOver, dropzoneProps,
        handleOpenPicker, handleCamera, handleGallery, handleDrop,
    };
}
