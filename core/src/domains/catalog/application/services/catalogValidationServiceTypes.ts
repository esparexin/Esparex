// ─── Types ────────────────────────────────────────────────────────────────────
export interface ValidationResult {
    ok: boolean;
    reason?: string;
}

export interface CategoryValidationResult {
    ok: boolean;
    invalidCategoryIds: string[];
}
