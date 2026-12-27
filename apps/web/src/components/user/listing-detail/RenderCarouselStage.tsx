"use client";
import { SafeImage } from "@/components/common/SafeImage";
import { ArrowLeft, Button, Share2, Heart, ChevronLeft, ChevronRight } from "@esparex/ui";
import { DETAIL_IMAGE_SIZES } from "@/lib/imageSizes";
import { useCarouselNavigation } from './useCarouselNavigation';

export function renderCarouselStage(carouselNavigationState: NonNullable<ReturnType<typeof useCarouselNavigation>>) {
    const {
        title, isFavorited, onFavorite, onBack, onShare, showActionButtons, currentImageIndex,
        triggerRef, openGallery, safeImages, nextImage, prevImage, handleTouchStart, handleTouchEnd,
    } = carouselNavigationState;
    const actionClass = "h-11 w-11 rounded-full bg-white/90 dark:bg-black/75 backdrop-blur-md hover:bg-white dark:hover:bg-black shadow-sm border border-border/40 transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none";
    return (
        <div
            className="relative w-full aspect-[4/3] sm:aspect-[16/10] max-h-[440px] bg-muted/60 dark:bg-card/80 md:rounded-2xl overflow-hidden group/main cursor-pointer flex items-center justify-center md:border border-border/80 md:shadow-sm select-none"
        >
            <button
                type="button"
                className="relative w-full h-full focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                ref={triggerRef}
                onClick={openGallery}
                aria-label={`View fullscreen photo ${currentImageIndex + 1} of ${safeImages.length} for ${title}`}
            >
                <SafeImage
                    src={safeImages[currentImageIndex]!}
                    alt={`Listing image ${currentImageIndex + 1} of ${safeImages.length}: ${title}`}
                    fill
                    sizes={DETAIL_IMAGE_SIZES}
                    priority
                    className="w-full h-full object-contain pointer-events-none"
                />
            </button>

            <div className="absolute top-2.5 left-2.5 z-10 md:hidden">
                <Button size="icon" variant="secondary" className={actionClass} onClick={onBack} aria-label="Go back">
                    <ArrowLeft className="size-5" />
                </Button>
            </div>
            {showActionButtons && (
                <div className="absolute top-2.5 right-2.5 z-10 flex gap-1.5">
                    <Button
                        size="icon"
                        variant="secondary"
                        className={actionClass}
                        onClick={onShare}
                        aria-label="Share this listing"
                    >
                        <Share2 className="h-4 w-4 text-foreground" />
                    </Button>
                    <Button
                        size="icon"
                        variant="secondary"
                        className={actionClass}
                        onClick={onFavorite}
                        aria-label={isFavorited ? "Remove from saved ads" : "Save this listing"}
                    >
                        <Heart
                            className={`h-4 w-4 transition-colors ${
                                isFavorited ? "fill-destructive text-destructive" : "text-foreground"
                            }`}
                        />
                    </Button>
                </div>
            )}

            {safeImages.length > 1 && (
                <>
                    <span aria-live="polite" className="absolute bottom-6 right-3 md:bottom-3 rounded-full bg-black/75 text-white text-caption px-3 py-1 font-medium pointer-events-none">
                        {currentImageIndex + 1} / {safeImages.length}
                    </span>
                    <button
                        type="button"
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 h-11 w-11 rounded-full bg-black/40 hover:bg-black/65 active:bg-black/80 text-white backdrop-blur-md flex items-center justify-center transition-all shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                        onClick={prevImage}
                        aria-label="Previous photo"
                    >
                        <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                        type="button"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 h-11 w-11 rounded-full bg-black/40 hover:bg-black/65 active:bg-black/80 text-white backdrop-blur-md flex items-center justify-center transition-all shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                        onClick={nextImage}
                        aria-label="Next photo"
                    >
                        <ChevronRight className="h-5 w-5" />
                    </button>
                </>
            )}
        </div>
    );
}
