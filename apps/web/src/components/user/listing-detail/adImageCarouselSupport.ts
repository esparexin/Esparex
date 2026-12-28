"use client";

import type { FavoriteStatus } from "@/hooks/listings/useFavoriteAd";

export interface AdImageCarouselProps {
    images: string[];
    title: string;
    isFavorited: FavoriteStatus;
    onFavorite: () => void;
    onBack: () => void;
    onShare: () => void;
    showActionButtons?: boolean;
}

export const SWIPE_THRESHOLD = 40;
