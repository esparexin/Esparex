import Image from "next/image";
import { FileText, Upload, X } from "@esparex/ui";
import { Button } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { UploadSourcePicker } from "@/components/user/shared/UploadSourcePicker";
import { getBusinessFileMeta, getBusinessFileName } from "./useFilePreviewUrl";
import { FormError } from "@esparex/ui";
import { useFileUploadCardModel } from './useFileUploadCardModel';

export function FileUploadCard(...args: Parameters<typeof useFileUploadCardModel>) {
    const fileUploadCardModelState = useFileUploadCardModel(...args);
    const {
        title, file, onRemove, accept, setLocalError, pickerOpen, setPickerOpen, cameraInputRef,
        galleryInputRef, previewUrl, showImagePreview, effectiveError, handleOpenPicker, handleCamera,
        handleGallery, handleFileSelection,
    } = fileUploadCardModelState;

    return (
        <div className="space-y-1">
            <p className="text-caption sm:text-small font-medium text-foreground-secondary truncate">
                {title} <span className="text-destructive">*</span>
            </p>

            {file ? (
                <div className="group relative h-24 sm:h-28 w-full overflow-hidden rounded-2xl border border-border bg-muted/40">
                    {showImagePreview && previewUrl ? (
                        <Image
                            src={previewUrl}
                            alt={title}
                            fill
                            unoptimized
                            sizes="(max-width: 768px) 50vw, 25vw"
                            className="object-cover"
                        />
                    ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center p-2 text-center">
                            <FileText className="h-6 w-6 text-foreground-subtle mb-0.5" />
                            <span className="truncate text-caption font-semibold text-foreground max-w-full px-2">
                                {getBusinessFileName(file)}
                            </span>
                            <span className="text-tiny text-foreground-subtle mt-0.5">
                                {getBusinessFileMeta(file)}
                            </span>
                        </div>
                    )}
                    <div className="absolute inset-0 flex items-start justify-between bg-gradient-to-t from-black/60 via-transparent to-transparent p-2 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                        <span className="rounded-full bg-success-dark px-2 py-0.5 text-tiny font-bold text-white shadow-sm">
                            Attached
                        </span>
                        <Button
                            type="button"
                            size="icon"
                            variant="secondary"
                            onClick={() => {
                                setLocalError(null);
                                onRemove();
                            }}
                            aria-label={`Remove ${title}`}
                            className="h-8 w-8 rounded-full bg-background/90 text-foreground-secondary shadow-sm hover:bg-background focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                        >
                            <X className="size-[theme(spacing[3.5])] text-destructive" />
                        </Button>
                    </div>
                </div>
            ) : (
                <button
                    type="button"
                    onClick={handleOpenPicker}
                    aria-label={`Upload ${title}`}
                    className={cn(
                        "flex h-24 sm:h-28 w-full cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/30 px-3 text-center transition-all hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary touch-manipulation",
                        effectiveError && "border-destructive/40 bg-destructive/5"
                    )}
                >
                    <Upload className="mb-1.5 h-5 w-5 text-foreground-subtle" />
                    <span className="text-caption font-semibold text-foreground-secondary">Choose file</span>
                    <span className="mt-0.5 text-tiny text-foreground-subtle">PDF, JPG up to 10MB</span>
                </button>
            )}

            <input
                ref={cameraInputRef}
                id={`reg-${title.toLowerCase().replace(/[^a-z0-9]/g, "-")}-camera`}
                name={`reg-${title.toLowerCase().replace(/[^a-z0-9]/g, "-")}-camera`}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                tabIndex={-1}
                aria-label={`Take photo of ${title}`}
                onChange={(e) => {
                    handleFileSelection(e.target.files?.[0]);
                    e.target.value = "";
                }}
            />

            <input
                ref={galleryInputRef}
                id={`reg-${title.toLowerCase().replace(/[^a-z0-9]/g, "-")}`}
                name={`reg-${title.toLowerCase().replace(/[^a-z0-9]/g, "-")}`}
                type="file"
                accept={accept}
                className="hidden"
                tabIndex={-1}
                aria-label={`Upload ${title}`}
                onChange={(e) => {
                    handleFileSelection(e.target.files?.[0]);
                    e.target.value = "";
                }}
            />

            <UploadSourcePicker
                open={pickerOpen}
                onOpenChange={setPickerOpen}
                onCamera={handleCamera}
                onGallery={handleGallery}
                variant="document"
                title={`Upload ${title}`}
            />

            <FormError message={effectiveError} />
        </div>
    );
}
