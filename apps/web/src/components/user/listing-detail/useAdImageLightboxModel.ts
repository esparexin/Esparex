"use client";
import { useState, useEffect, useCallback } from "react";

import { usePhotoGesture } from "./useCarouselNavigation";

interface AdImageLightboxProps {
    triggerRef: React.RefObject<HTMLButtonElement | null>;
    isOpen: boolean;
    images: string[];
    currentIndex: number;
    title: string;
    onClose: () => void;
    onNext: () => void;
    onPrev: () => void;
}


export function useAdImageLightboxModel({
    triggerRef, isOpen,
    images,
    currentIndex,
    title,
    onClose,
    onNext,
    onPrev,
}: AdImageLightboxProps) {

    const [isZoomed, setIsZoomed] = useState(false);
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

    const imageGesture = usePhotoGesture(handleNext, handlePrev, toggleZoom, isZoomed);

    return {
        isOpen, images, currentIndex, title, isZoomed, toggleZoom, handleNext, handlePrev, handleClose,
        triggerRef, imageGesture,
    };
}
