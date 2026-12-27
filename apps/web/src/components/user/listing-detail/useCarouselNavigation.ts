"use client";
import { useState, useRef, useCallback } from "react";
import { DEFAULT_IMAGE_PLACEHOLDER, toSafeImageArray } from "@/lib/image/imageUrl";
import { type AdImageCarouselProps, SWIPE_THRESHOLD } from './adImageCarouselSupport';

export function useCarouselNavigation({
    images,
    title,
    isFavorited,
    onFavorite,
    onBack, onShare,
    showActionButtons = true,
}: AdImageCarouselProps) {

    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [isLightboxOpen, setIsLightboxOpen] = useState(false);
    const triggerRef = useRef<HTMLButtonElement>(null);

    const normalizedImages = toSafeImageArray(images);
    const safeImages = normalizedImages.length > 0 ? normalizedImages : [DEFAULT_IMAGE_PLACEHOLDER];

    const nextImage = useCallback(() => {
        setCurrentImageIndex((prev) => (prev + 1) % safeImages.length);
    }, [safeImages.length]);

    const prevImage = useCallback(() => {
        setCurrentImageIndex((prev) => (prev - 1 + safeImages.length) % safeImages.length);
    }, [safeImages.length]);

    const gallery = usePhotoGesture(nextImage, prevImage, () => setIsLightboxOpen(true));

    return {
        title, isFavorited, onFavorite, onBack, onShare, showActionButtons, currentImageIndex,
        setCurrentImageIndex, isLightboxOpen, setIsLightboxOpen, safeImages, nextImage, prevImage,
        triggerRef, openGallery: gallery.onClick, handleTouchStart: gallery.onTouchStart, handleTouchEnd: gallery.onTouchEnd,
    };
}

export function usePhotoGesture(next: () => void, prev: () => void, activate: () => void, zoomed = false) {
    const start = useRef<React.Touch | null>(null);
    const suppressClick = useRef(false);
    return {
        onTouchStart(event: React.TouchEvent) {
            suppressClick.current = event.touches.length > 1;
            start.current = zoomed || suppressClick.current ? null : event.touches[0] ?? null;
        },
        onTouchEnd(event: React.TouchEvent) {
            const first = start.current;
            start.current = null;
            const last = event.changedTouches[0];
            if (!first || !last) return;
            const dx = first.clientX - last.clientX;
            if (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dx) <= Math.abs(first.clientY - last.clientY)) return;
            suppressClick.current = true;
            if (dx > 0) next();
            else prev();
        },
        onClick(event: React.MouseEvent) {
            event.stopPropagation();
            if (!event.detail || !suppressClick.current) activate();
            suppressClick.current = false;
        },
    };
}
