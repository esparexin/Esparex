"use client";
import type { ListingImage } from "@/types/listing";

export interface ListingImagesFieldProps {
    maxImages?: number;
    images: ListingImage[];
    onUpload: (files: File[]) => void;
    onRemove: (idOrIndex: string | number) => void;
    onSetMain?: (index: number) => void;
    onReorder?: (startIndex: number, endIndex: number) => void;
    firstImageBadgeLabel?: string;
    error?: string;
    helperText?: string;
    disabled?: boolean;
}
