export type ErrorType = "network" | "timeout" | "server" | "not_found" | "unknown";
export type SelectorVariant = "inline" | "panel";

export interface LocationError {
    type: ErrorType;
    message: string;
    retryable: boolean;
}

export { LOCATION_SUGGESTION_LIMIT as MAX_DROPDOWN_RESULTS } from "@esparex/contracts";
export const SEARCH_DEBOUNCE_MS = 200;

export const ERROR_MESSAGES: Record<ErrorType, string> = {
    network: "No internet connection. Please check your network.",
    timeout: "Search is taking longer than usual. Please try again.",
    server: "Our servers are busy. Please try again in a moment.",
    not_found: "No locations found. Try a different search.",
    unknown: "Unable to resolve location. Please select your location manually.",
};
