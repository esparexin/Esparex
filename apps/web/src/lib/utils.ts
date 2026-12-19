export { cn } from "@esparex/ui";

export function getPreferredScrollBehavior(): ScrollBehavior {
    if (typeof document !== "undefined" && document.documentElement?.dataset?.keyboardOpen === "true") return "instant";
    return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
        ? "auto" : "smooth";
}
