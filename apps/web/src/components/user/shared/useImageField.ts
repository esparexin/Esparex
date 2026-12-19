"use client";
import { MAX_AD_IMAGES } from "@esparex/contracts";
import { useState, useCallback } from "react";
import { useAttachmentPicker, useImageDropzone } from "./useImageDropzone";
import { useIsMobileDevice } from "@/hooks/useMobile";
import { type ListingImagesFieldProps } from './listingImagesFieldTypes';

export function useImageField({
    maxImages = MAX_AD_IMAGES,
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

    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
    const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);

    // responsive-exception: device-capability branching for camera/gallery picker (dynamic behavior).
    const isMobileDevice = useIsMobileDevice();

    const { isDraggingOver, dropzoneProps } = useImageDropzone({ onUpload, disabled });

    const picker = useAttachmentPicker({ disabled, directGallery: !isMobileDevice });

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
        maxImages, images, onUpload, onRemove, onSetMain, onReorder, firstImageBadgeLabel, error, helperText,
        disabled, ...picker, draggedIndex, setDraggedIndex, dropTargetIndex,
        setDropTargetIndex, isDraggingOver, dropzoneProps,
        handleDrop,
    };
}
