import { Upload } from "@esparex/ui";
import { Button } from "@esparex/ui";
import { FormError } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { BUSINESS_IMAGE_ACCEPT, SHOP_PHOTO_LIMIT } from "@/schemas/businessUpload.validators";
import { UploadSourcePicker } from "@/components/user/shared/UploadSourcePicker";
import { useShopPhotos } from './useShopPhotos';
import { ShopImageTile } from './ShopImageTile';
import { type ShopPhotosFieldProps } from './shopPhotosFieldTypes';

export function ShopPhotosField(props: ShopPhotosFieldProps) {
    const shopPhotosState = useShopPhotos(props);
    const {
        formData, localError, pickerOpen, setPickerOpen, cameraInputRef, galleryInputRef,
        removeShopImage, handleShopImageUpload, isDraggingOver, dropzoneProps, handleOpenPicker,
        handleCamera, handleGallery,
    } = shopPhotosState;

    return (
        <div className="space-y-1">
            <p className="text-caption sm:text-small font-medium text-foreground-secondary truncate">
                Shop photo <span className="text-destructive">*</span>
            </p>

            <div className="grid grid-cols-1 gap-2">
                {formData.images.map((file, index) => (
                    <ShopImageTile
                        key={`${typeof file === "string" ? file : file.name}-${index}`}
                        file={file}
                        index={index}
                        total={formData.images.length}
                        onRemove={() => removeShopImage(index)}
                    />
                ))}

                {formData.images.length < SHOP_PHOTO_LIMIT && (
                    <div
                        {...dropzoneProps}
                        className={cn(
                            "flex min-h-[96px] sm:min-h-[104px] w-full flex-col items-center justify-center rounded-2xl border border-dashed p-3 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                            isDraggingOver
                                ? "border-primary bg-primary/10 scale-[1.02] shadow-md"
                                : "border-border bg-muted/30 hover:border-primary/40 hover:bg-primary/5"
                        )}
                    >
                        <span className="text-tiny font-medium text-foreground-subtle mb-1.5">
                            {formData.images.length}/{SHOP_PHOTO_LIMIT} uploaded
                        </span>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleOpenPicker}
                            aria-label="Add shop photo"
                            className="flex h-9 items-center justify-center gap-1.5 rounded-xl border-border bg-card px-4 text-caption font-semibold text-foreground-secondary shadow-sm hover:bg-muted hover:border-border focus-visible:ring-2 focus-visible:ring-primary touch-manipulation"
                        >
                            <Upload className="size-[theme(spacing[3.5])] text-primary" />
                            <span>+ Add Photo</span>
                        </Button>
                    </div>
                )}
            </div>

            <input
                ref={cameraInputRef}
                id="reg-shop-camera"
                name="reg-shop-camera"
                type="file"
                accept={BUSINESS_IMAGE_ACCEPT}
                capture="environment"
                className="hidden"
                tabIndex={-1}
                aria-label="Take shop photo with camera"
                onChange={(e) => {
                    if (e.target.files) handleShopImageUpload(e.target.files);
                    e.target.value = "";
                }}
            />

            <input
                ref={galleryInputRef}
                id="reg-shop-images"
                name="reg-shop-images"
                type="file"
                accept={BUSINESS_IMAGE_ACCEPT}
                multiple
                className="hidden"
                tabIndex={-1}
                aria-label="Add shop photos"
                onChange={(e) => {
                    if (e.target.files) handleShopImageUpload(e.target.files);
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

            <FormError message={formData.errors?.images || localError || undefined} />
        </div>
    );
}
