import { useState, useEffect } from "react";
import { UseFormReturn } from "react-hook-form";
import { AdPayload as PostAdFormData } from "@/schemas/adPayload.schema";
import { checkAiStatus } from "@/lib/api/user/ai";
import { ListingCategory } from "@/types/listing";
import { SparePart } from "@/lib/api/user/masterData";
import type { AiCache } from "../context/types";

export function useAiAvailability(form: UseFormReturn<PostAdFormData>, categoryMap: Record<string, ListingCategory>, availableSpareParts: SparePart[], setFormError: (error: string | null) => void) {

    const [isGeneratingAI, setIsGeneratingAI] = useState<'title' | 'description' | null>(null);
    const [isAiAvailable, setIsAiAvailable] = useState(true);
    const [aiCache, setAiCache] = useState<AiCache | null>(null);
    const [titleVariantIndex, setTitleVariantIndex] = useState(0);

    useEffect(() => {
        if (isAiAvailable) return;

        let timeoutId: NodeJS.Timeout;
        const pollStatus = async () => {
            try {
                const status = await checkAiStatus();
                if (status.available) {
                    setIsAiAvailable(true);
                } else if (status.retryAfter > 0) {
                    timeoutId = setTimeout(pollStatus, status.retryAfter * 1000);
                }
            } catch {
                // Ignore background polling errors
            }
        };

        // Initial check after 30 seconds if backend didn't provide a specific retryAfter during the error
        timeoutId = setTimeout(pollStatus, 30000);

        return () => clearTimeout(timeoutId);
    }, [isAiAvailable]);

    return {
        form, categoryMap, availableSpareParts, setFormError, isGeneratingAI, setIsGeneratingAI,
        isAiAvailable, setIsAiAvailable, aiCache, setAiCache, titleVariantIndex, setTitleVariantIndex,
    };
}
