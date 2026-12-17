"use client";

export const DRAFT_VERSION = 1;

export const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

// 24 Hours
export interface DraftStorageEnvelope<T> {
    version: number;
    updatedAt: number;
    idempotencyKey: string;
    form: T;
}

export function getBusinessDraftKey(userId?: string | null): string {
    return `esparex:draft:v1:business:${userId || "anonymous"}`;
}
