"use client";

export interface AdImageCarouselProps {
    images: string[];
    title: string;
    isFavorited: boolean;
    onFavorite: () => void;
    onBack: () => void;
    onShare: () => void;
    showActionButtons?: boolean;
}

export const SWIPE_THRESHOLD = 40;
