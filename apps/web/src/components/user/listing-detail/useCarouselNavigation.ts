"use client";
import { useState, useRef, useCallback } from "react";
import { DEFAULT_IMAGE_PLACEHOLDER, toSafeImageArray } from "@/lib/image/imageUrl";
import { type AdImageCarouselProps, SWIPE_THRESHOLD } from './adImageCarouselSupport';

export function useCarouselNavigation({
    images,
    title,
    isFavorited,
    onFavorite,
    onShare,
    showActionButtons = true,
}: AdImageCarouselProps) {

    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [isLightboxOpen, setIsLightboxOpen] = useState(false);
    const touchStartX = useRef<number | null>(null);

    const normalizedImages = toSafeImageArray(images);
    const safeImages = normalizedImages.length > 0 ? normalizedImages : [DEFAULT_IMAGE_PLACEHOLDER];

    const nextImage = useCallback(() => {
        setCurrentImageIndex((prev) => (prev + 1) % safeImages.length);
    }, [safeImages.length]);

    const prevImage = useCallback(() => {
        setCurrentImageIndex((prev) => (prev - 1 + safeImages.length) % safeImages.length);
    }, [safeImages.length]);

    const handleTouchStart = (e: React.TouchEvent) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
    };

    const handleTouchEnd = (e: React.TouchEvent) => {
        if (touchStartX.current === null) return;
        const diff = touchStartX.current - (e.changedTouches[0]?.clientX ?? 0);
        if (Math.abs(diff) >= SWIPE_THRESHOLD) {
            if (diff > 0) {
                nextImage();
            } else {
                prevImage();
            }
        }
        touchStartX.current = null;
    };

    return {
        title, isFavorited, onFavorite, onShare, showActionButtons, currentImageIndex,
        setCurrentImageIndex, isLightboxOpen, setIsLightboxOpen, safeImages, nextImage, prevImage,
        handleTouchStart, handleTouchEnd,
    };
}
