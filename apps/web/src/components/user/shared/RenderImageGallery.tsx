"use client";
import { focusSheetTrigger } from "@/hooks/useVisualViewport";
import { Upload } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { Stack } from "@esparex/ui";
import { UploadSourcePicker } from "./UploadSourcePicker";
import { ListingImageTile } from "./ListingImageTile";
import { useImageField } from './useImageField';

export function renderImageGallery(imageFieldState: NonNullable<ReturnType<typeof useImageField>>) {
    const {
        maxImages, images, onUpload, onRemove, onSetMain, onReorder, firstImageBadgeLabel, disabled, pickerOpen,
        setPickerOpen, draggedIndex, setDraggedIndex, dropTargetIndex, setDropTargetIndex,
        cameraInputRef, galleryInputRef, isDraggingOver, dropzoneProps, handleOpenPicker, handleCamera,
        handleGallery, handleDrop, photoActions,
    } = imageFieldState;
    return (
        <div className="w-full" {...dropzoneProps}>
            <Stack gap="md">
                {images.length === 0 ? (
                    <div className="w-full">
                        {disabled ? (
                            <div className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-primary/20 bg-primary/5 text-primary animate-pulse px-4" role="status">
                                <div className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                                <span className="text-caption font-semibold">Processing & Compressing Photos...</span>
                            </div>
                        ) : (
                            <button
                                type="button"
                                ref={node => { photoActions.current[0] = node; }}
                                name="images"
                                disabled={disabled}
                                onClickCapture={focusSheetTrigger} onClick={handleOpenPicker}
                                aria-label="Add product photos"
                                className={cn(
                                    "flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed text-body font-semibold transition-all cursor-pointer select-none active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                                    isDraggingOver
                                        ? "border-primary bg-primary/10 text-primary scale-[1.01] shadow-sm"
                                        : "border-primary/40 bg-primary/5 hover:bg-primary/10 hover:border-primary text-primary"
                                )}
                            >
                                <Upload className={cn("w-4 h-4 text-primary", isDraggingOver && "animate-bounce")} />
                                <span>{isDraggingOver ? "Drop photos here" : "+ Add Photos"}</span>
                                {!isDraggingOver && (
                                    <span className="text-tiny font-normal text-foreground-secondary ml-1">(First photo is cover)</span>
                                )}
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                        {images.map((img, index) => (
                            <ListingImageTile
                                key={img.id || index}
                                removeRef={node => { photoActions.current[index] = node; }}
                                img={img}
                                index={index}
                                totalImages={images.length}
                                disabled={disabled}
                                onReorder={onReorder}
                                onRemove={onRemove}
                                onSetMain={onSetMain}
                                firstImageBadgeLabel={firstImageBadgeLabel}
                                draggedIndex={draggedIndex}
                                dropTargetIndex={dropTargetIndex}
                                setDraggedIndex={setDraggedIndex}
                                setDropTargetIndex={setDropTargetIndex}
                                onDrop={handleDrop}
                            />
                        ))}

                        {/* Compact Add Photo Tile inside grid */}
                        {images.length < maxImages && (
                            <button
                                type="button"
                                name="images"
                                disabled={disabled}
                                onClickCapture={focusSheetTrigger} onClick={handleOpenPicker}
                                aria-label="Add more photos"
                                className="aspect-square flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border bg-card hover:bg-muted/40 hover:border-primary/50 text-foreground transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shadow-sm"
                            >
                                <Upload className="w-4 h-4 text-primary" />
                                <span className="text-tiny font-semibold text-muted-foreground">+ Add</span>
                            </button>
                        )}
                    </div>
                )}

                <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    tabIndex={-1}
                    aria-label="Take photo with camera"
                    disabled={disabled}
                    onChange={(e) => {
                        if (!e.target.files) return;
                        onUpload(Array.from(e.target.files));
                        e.target.value = "";
                    }}
                />

                <input
                    ref={galleryInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    tabIndex={-1}
                    aria-label="Choose photos from gallery"
                    disabled={disabled}
                    onChange={(e) => {
                        if (!e.target.files) return;
                        onUpload(Array.from(e.target.files));
                        e.target.value = "";
                    }}
                />

                <UploadSourcePicker
                    open={pickerOpen}
                    onOpenChange={setPickerOpen}
                    onCamera={handleCamera}
                    onGallery={handleGallery}
                    variant="listing"
                />
            </Stack>
        </div>
    );
}
