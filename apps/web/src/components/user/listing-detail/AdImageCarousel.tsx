"use client";
import { SafeImage } from "@/components/common/SafeImage";
import { AdImageLightbox } from "./AdImageLightbox";
import { useCarouselNavigation } from './useCarouselNavigation';
import { renderCarouselStage } from './RenderCarouselStage';
import { type AdImageCarouselProps } from './adImageCarouselSupport';

export function AdImageCarousel(props: AdImageCarouselProps) {
    const carouselNavigationState = useCarouselNavigation(props);
    const {
        title, currentImageIndex, setCurrentImageIndex, isLightboxOpen, setIsLightboxOpen, safeImages,
        nextImage, prevImage,
    } = carouselNavigationState;

    return (
        <section aria-label="Listing image gallery" className="-mx-4 sm:-mx-6 md:mx-0 md:space-y-2.5 max-md:after:relative max-md:after:block max-md:after:-mt-3 max-md:after:h-3 max-md:after:rounded-t-2xl max-md:after:bg-card max-md:after:pointer-events-none">
            {renderCarouselStage(carouselNavigationState)}

            {/* Thumbnail Carousel Row */}
            {safeImages.length > 1 && (
                <div className="hidden md:flex gap-2 overflow-x-auto py-1 scrollbar-hide" role="group" aria-label="Photo thumbnails">
                    {safeImages.map((image: string, index: number) => (
                        <button
                            key={index}
                            type="button"
                            aria-pressed={index === currentImageIndex}
                            onClick={() => setCurrentImageIndex(index)}
                            aria-label={`View photo ${index + 1} of ${safeImages.length}`}
                            className={`shrink-0 w-12 h-12 md:w-14 md:h-14 rounded-xl overflow-hidden border-2 transition-all duration-200 relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
                                index === currentImageIndex
                                    ? "border-primary ring-2 ring-primary/20 scale-95 opacity-100"
                                    : "border-border/60 hover:border-border opacity-70 hover:opacity-100"
                            }`}
                        >
                            <SafeImage
                                src={image}
                                alt={`Thumbnail ${index + 1}`}
                                fill
                                sizes="80px"
                                className="object-cover"
                            />
                        </button>
                    ))}
                </div>
            )}

            {/* Lightbox Modal */}
            <AdImageLightbox
                triggerRef={carouselNavigationState.triggerRef}
                isOpen={isLightboxOpen}
                images={safeImages}
                currentIndex={currentImageIndex}
                title={title}
                onClose={() => setIsLightboxOpen(false)}
                onNext={nextImage}
                onPrev={prevImage}
            />
        </section>
    );
}
