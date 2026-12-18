"use client";

export function formatLocationLine(primary: string, secondary?: string): { main: string; sub: string | null } {
    const trimmedPrimary = primary.trim();
    const trimmedSecondary = secondary?.trim() || "";

    if (!trimmedSecondary) {
        return { main: trimmedPrimary, sub: null };
    }

    // If primary already includes the secondary state (e.g. "Machaloddi, Telangana")
    if (trimmedPrimary.toLowerCase().endsWith(trimmedSecondary.toLowerCase())) {
        return { main: trimmedPrimary, sub: null };
    }

    return { main: trimmedPrimary, sub: `, ${trimmedSecondary}` };
}
