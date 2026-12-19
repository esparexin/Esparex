"use client";
import * as RadixDialog from "@radix-ui/react-dialog";
import { Dialog, DialogPortal, DialogTitle, zIndexStyle } from "@esparex/ui";
import { ChevronLeft, ChevronRight, X, Maximize } from "@esparex/ui";
import { useAdImageLightboxModel } from './useAdImageLightboxModel';

// px
export function AdImageLightbox(...args: Parameters<typeof useAdImageLightboxModel>) {
    const adImageLightboxModelState = useAdImageLightboxModel(...args);
    const {
        isOpen, images, currentIndex, title, isZoomed, toggleZoom, handleNext, handlePrev, handleClose,
        triggerRef, imageGesture,
    } = adImageLightboxModelState;

    if (!isOpen) return null;

    const currentImage = images[currentIndex] || "";

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
            <DialogPortal>
                {/* Full-bleed Backdrop Overlay */}
                <RadixDialog.Overlay
                    className="fixed inset-0 bg-black/95 backdrop-blur-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 duration-200"

                    // F-Z3: dialog tokens (was sheetOverlay/sheetContent — the
                    // lightbox sat below AlertDialog/popup layers).
                    style={zIndexStyle("dialogOverlay")}
                />

                {/* Dialog Content Frame */}
                <RadixDialog.Content
                    className="fixed inset-0 flex items-center justify-center overscroll-contain select-none touch-pan-y outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 duration-200"

                    style={zIndexStyle("dialogContent")}
                    onClick={handleClose}
                    onCloseAutoFocus={(event) => {
                        event.preventDefault();
                        triggerRef.current?.focus();
                    }}
                    aria-label={`Fullscreen image gallery: ${title}`}
                >
                    <DialogTitle className="sr-only">
                        {`Fullscreen image gallery: ${title}`}
                    </DialogTitle>

                    <div className="sr-only" aria-live="polite">
                        Image {currentIndex + 1} of {images.length}
                    </div>

                    {/* Top Toolbar */}
                    <div
                        className="absolute top-4 right-4 flex items-center gap-2 z-10"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={toggleZoom}
                            className="h-11 w-11 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                            aria-label={isZoomed ? "Zoom out" : "Zoom in"}
                        >
                            <Maximize className={`h-5 w-5 transition-transform ${isZoomed ? "scale-90 opacity-75" : "scale-100"}`} />
                        </button>
                        <button
                            type="button"
                            onClick={handleClose}
                            className="h-11 w-11 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                            aria-label="Close image viewer"
                            autoFocus
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    {/* Counter Badge */}
                    {images.length > 1 && (
                        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/60 border border-white/10 text-white text-caption font-semibold px-3.5 py-1 rounded-full pointer-events-none">
                            {currentIndex + 1} / {images.length}
                        </div>
                    )}

                    {/* Main Interactive Zoomable Image Area */}
                    <button
                        type="button"
                        aria-label="Zoom photo"
                        aria-pressed={isZoomed}
                        className="relative flex items-center justify-center w-full h-full max-h-[88vh] mx-2 sm:mx-4 overflow-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
                        {...imageGesture}
                    >
                        <img
                            src={currentImage}
                            alt={`Fullscreen photo ${currentIndex + 1} of ${images.length}: ${title}`}
                            className={`max-h-[85vh] max-w-[92vw] object-contain rounded-xl shadow-2xl transition-transform duration-200 cursor-zoom-in ${
                                isZoomed ? "scale-175 sm:scale-200 cursor-zoom-out" : "scale-100"
                            }`}
                        />
                    </button>

                    {/* Prev / Next Navigation Chevrons */}
                    {images.length > 1 && !isZoomed && (
                        <>
                            <button
                                type="button"
                                className="absolute left-3 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-black/40 hover:bg-black/70 border border-white/10 flex items-center justify-center text-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handlePrev();
                                }}
                                aria-label="Previous image"
                            >
                                <ChevronLeft className="h-6 w-6" />
                            </button>
                            <button
                                type="button"
                                className="absolute right-3 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-black/40 hover:bg-black/70 border border-white/10 flex items-center justify-center text-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleNext();
                                }}
                                aria-label="Next image"
                            >
                                <ChevronRight className="h-6 w-6" />
                            </button>
                        </>
                    )}
                </RadixDialog.Content>
            </DialogPortal>
        </Dialog>
    );
}
