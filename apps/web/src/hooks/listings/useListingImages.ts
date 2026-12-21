"use client";
import { useCallback, useEffect, useMemo } from "react";
import { useImageUploads } from './useImageUploads';

/**
 * 🖼️ Unified Image Hook for Listings
 * Handles selection, validation, compression, and duplicate detection.
 */
export function useListingImages(...args: Parameters<typeof useImageUploads>) {
    const imageUploadsState = useImageUploads(...args);
    const {
        listingImages, setListingImages, listingImagesRef, isUploadingImages, imageUploadError,
        setImageUploadError, addImages,
    } = imageUploadsState;

    const removeImage = useCallback((indexOrId: string | number) => {
        setImageUploadError(null);
        setListingImages(prev => {
            const index = typeof indexOrId === "number" ? indexOrId : prev.findIndex(img => img.id === indexOrId);
            if (!Number.isInteger(index) || index < 0 || index >= prev.length) return prev;
            const copy = [...prev];
            const removed = copy.splice(index, 1)[0];
            if (removed && !removed.isRemote && removed.preview) {
                URL.revokeObjectURL(removed.preview);
            }
            return copy;
        });
    }, [setImageUploadError, setListingImages]);

    const setMainImage = useCallback((index: number) => {
        if (index <= 0) return;
        setListingImages(prev => {
            if (index >= prev.length) return prev;
            const copy = [...prev];
            const [item] = copy.splice(index, 1);
            if (item) {
                copy.unshift(item);
            }
            return copy;
        });
    }, [setListingImages]);

    const reorderImages = useCallback((startIndex: number, endIndex: number) => {
        if (startIndex === endIndex) return;
        setListingImages(prev => {
            if (startIndex < 0 || startIndex >= prev.length || endIndex < 0 || endIndex >= prev.length) return prev;
            const copy = [...prev];
            const [moved] = copy.splice(startIndex, 1);
            if (moved) {
                copy.splice(endIndex, 0, moved);
            }
            return copy;
        });
    }, [setListingImages]);

    const clearImages = useCallback(() => {
        setListingImages(prev => {
            prev.forEach(img => {
                if (!img.isRemote && img.preview) URL.revokeObjectURL(img.preview);
            });
            return [];
        });
    }, [setListingImages]);

    // Cleanup on unmount
    useEffect(() => {
        const activeImages = listingImagesRef;
        return () => {
            activeImages.current.forEach(img => {
                if (!img.isRemote && img.preview) {
                    URL.revokeObjectURL(img.preview);
                }
            });
        };
    }, [listingImagesRef]);

    return useMemo(() => ({
        listingImages,
        setListingImages,
        isUploadingImages,
        imageUploadError,
        setImageUploadError,
        addImages,
        removeImage,
        setMainImage,
        reorderImages,
        clearImages,
    }), [
        listingImages,
        setListingImages,
        isUploadingImages,
        imageUploadError,
        setImageUploadError,
        addImages,
        removeImage,
        setMainImage,
        reorderImages,
        clearImages
    ]);
}
