"use client";
import { AlertCircle } from "@esparex/ui";
import { Stack } from "@esparex/ui";
import { useImageField } from './useImageField';
import { renderImageGallery } from './RenderImageGallery';
import { type ListingImagesFieldProps } from './listingImagesFieldTypes';

export function ListingImagesField(props: ListingImagesFieldProps) {
    const imageFieldState = useImageField(props);
    const { maxImages, images, error, helperText } = imageFieldState;

    return (
        <Stack gap="sm">
            <div className="flex justify-between items-center mb-1.5">
                <span className="text-caption sm:text-small font-medium text-foreground-secondary">
                    Photos (up to {maxImages})
                </span>
                <span role="status" className="text-tiny font-medium text-muted-foreground">
                    {images.length}/{maxImages} selected
                </span>
            </div>

            {renderImageGallery(imageFieldState)}

            {(error || helperText) && (
                <div className="mt-1.5">
                    {error ? (
                        <div role="alert" className="flex items-center gap-1.5 text-destructive text-caption font-medium">
                            <AlertCircle className="size-[theme(spacing[3.5])]" />
                            <span>{error}</span>
                        </div>
                    ) : (
                        <p className="text-muted-foreground text-caption">{helperText}</p>
                    )}
                </div>
            )}
        </Stack>
    );
}
