"use client";

export const DRAFT_VERSION = 1;

const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

// 24 Hours
export interface DraftStorageEnvelope<T> {
    version: number;
    updatedAt: number;
    idempotencyKey: string;
    form: T;
}

export function getBusinessDraftKey(userId?: string | null): string {
    return `esparex:draft:v${DRAFT_VERSION}:business:${userId || "anonymous"}`;
}

export function getPostAdDraftKey(userId: string) {
    return `esparex:draft:v${DRAFT_VERSION}:post-ad:${userId}`;
}

export function readDraft(storage: "sessionStorage" | "localStorage", key: string) {
    if (typeof window === "undefined") return undefined;
    try {
        const raw = window[storage].getItem(key);
        if (!raw) return undefined;
        const draft = JSON.parse(raw) as DraftStorageEnvelope<Record<string, unknown>>;
        if (draft?.version === DRAFT_VERSION && typeof draft.updatedAt === "number" &&
            Date.now() - draft.updatedAt <= DRAFT_TTL_MS && typeof draft.idempotencyKey === "string" &&
            draft.form && typeof draft.form === "object" && !Array.isArray(draft.form)) return draft;
    } catch {
        // Storage may be blocked or contain malformed JSON.
    }
    return undefined;
}
