import { isAPIError } from "@/lib/api/APIError";
import { ErrorCategory, EsparexError } from "@/lib/errorHandler";

export interface UseBusinessOptions {
    enabled?: boolean;
    includeStats?: boolean;
    silent?: boolean;
}

export function isHandledBusinessLoadFailure(error: unknown): boolean {
    if (isAPIError(error)) {
        return error.source === "network" || error.source === "health-gate";
    }

    if (error instanceof EsparexError) {
        return (
            error.category === ErrorCategory.NETWORK ||
            error.context?.source === "network" ||
            error.context?.source === "health-gate"
        );
    }

    return false;
}
