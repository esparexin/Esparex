"use client";
import type { ListingImage } from "@/types/listing";
import { apiClient } from "@/lib/api/client";

export async function uploadListingImages(imagesToProcess: ListingImage[]) {
    // 1. Image Upload Pipeline (Parallel S3 Pre-upload)
    const csrfToken = (await apiClient.getCsrfToken()) || "";
    const headers = { "x-csrf-token": csrfToken };

    const finalImageUrls: string[] = await Promise.all(
        imagesToProcess.map(async (img, idx) => {
            if (!img) return "";
            if (img.isRemote) return img.preview;
            if (typeof img.preview === 'string' && img.preview.startsWith('http')) return img.preview;
            if (!img.file) return "";

            const formData = new FormData();
            formData.append("image", img.file);
            formData.append("folder", "ads");

            // Same-origin Next.js route proxy (app/api/upload/ad-image) — intentionally
            // not via buildUserApiUrl (backend URL); route forwards to backend with CSRF.
            const response = await fetch("/api/upload/ad-image", {
                method: "POST",
                headers,
                body: formData,
                credentials: "include",
            });
            const payload = await response.json().catch(() => ({} as { success?: boolean; url?: string; error?: string }));
            const remoteUrl = typeof payload?.url === "string" ? payload.url : "";

            if (!response.ok || !remoteUrl) {
                throw new Error(payload?.error || `Failed to upload image ${idx + 1}. Please try again.`);
            }

            return remoteUrl;
        })
    ).then((urls) => urls.filter((url): url is string => Boolean(url)));
    return finalImageUrls;
}
