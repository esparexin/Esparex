"use client";
import { useState, useRef, useEffect, useCallback } from "react";

interface AdImageLightboxProps {
    isOpen: boolean;
    images: string[];
    currentIndex: number;
    title: string;
    onClose: () => void;
    onNext: () => void;
    onPrev: () => void;
}

const SWIPE_THRESHOLD = 50;

export function useAdImageLightboxModel({
    isOpen,
    images,
    currentIndex,
    title,
    onClose,
    onNext,
    onPrev,
}: AdImageLightboxProps) {

    const [isZoomed, setIsZoomed] = useState(false);
    const touchStartX = useRef<number | null>(null);
    const lastTapTimeRef = useRef<number>(0);

    const toggleZoom = useCallback(() => {
        setIsZoomed((prev) => !prev);
    }, []);

    const handleNext = useCallback(() => {
        setIsZoomed(false);
        onNext();
    }, [onNext]);

    const handlePrev = useCallback(() => {
        setIsZoomed(false);
        onPrev();
    }, [onPrev]);

    const handleClose = useCallback(() => {
        setIsZoomed(false);
        onClose();
    }, [onClose]);

    // Keyboard arrow navigation (Escape and Tab focus trapping are handled automatically by Radix Dialog)
    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "ArrowLeft") {
                e.preventDefault();
                handlePrev();
            } else if (e.key === "ArrowRight") {
                e.preventDefault();
                handleNext();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen, handleNext, handlePrev]);

    const handleTouchStart = (e: React.TouchEvent) => {
        if (isZoomed) return;
        touchStartX.current = e.touches[0]?.clientX ?? null;
    };

    const handleTouchEnd = (e: React.TouchEvent) => {
        // Double-tap zoom detection for mobile
        const now = Date.now();
        if (now - lastTapTimeRef.current < 300) {
            toggleZoom();
            lastTapTimeRef.current = 0;
            return;
        }
        lastTapTimeRef.current = now;

        if (isZoomed || touchStartX.current === null) return;
        const diff = touchStartX.current - (e.changedTouches[0]?.clientX ?? 0);
        if (Math.abs(diff) >= SWIPE_THRESHOLD) {
            if (diff > 0) {
                onNext();
            } else {
                onPrev();
            }
        }
        touchStartX.current = null;
    };

    return {
        isOpen, images, currentIndex, title, isZoomed, toggleZoom, handleNext, handlePrev, handleClose,
        handleTouchStart, handleTouchEnd,
    };
}
