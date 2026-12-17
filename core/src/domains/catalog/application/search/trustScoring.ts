import type { CatalogTrustSignals, TrustAgingDecision } from './types';
import { telemetry } from './telemetry';

const TRUST_REVIEW_AGE_DAYS = 180;
const MODERATOR_INACTIVE_DECAY_DAYS = 90;

const clamp01 = (value: unknown, fallback = 0.5): number => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return fallback;
    return Math.min(1, Math.max(0, numeric));
};

const getTrustSignals = (item: Record<string, unknown>): CatalogTrustSignals => {
    const source = item.marketplaceTrust && typeof item.marketplaceTrust === 'object'
        ? item.marketplaceTrust as Record<string, unknown>
        : item.searchGovernance && typeof item.searchGovernance === 'object'
            ? item.searchGovernance as Record<string, unknown>
            : item;
    return {
        catalogTrustScore: clamp01(source.catalogTrustScore ?? item.catalogTrustScore, 0.72),
        variantTrustScore: clamp01(source.variantTrustScore ?? item.variantTrustScore, 0.66),
        aliasTrustScore: clamp01(source.aliasTrustScore ?? item.aliasTrustScore, 0.62),
        synonymTrustScore: clamp01(source.synonymTrustScore ?? item.synonymTrustScore, 0.58),
        transliterationTrustScore: clamp01(source.transliterationTrustScore ?? item.transliterationTrustScore, 0.64),
        moderatorTrustScore: clamp01(source.moderatorTrustScore ?? item.moderatorTrustScore, 0.7),
        moderationReliabilityScore: clamp01(source.moderationReliabilityScore ?? item.moderationReliabilityScore, 0.7),
        aliasApprovalConfidence: clamp01(source.aliasApprovalConfidence ?? item.aliasApprovalConfidence, 0.6),
        synonymApprovalConfidence: clamp01(source.synonymApprovalConfidence ?? item.synonymApprovalConfidence, 0.55),
        popularityConfidenceScore: clamp01(source.popularityConfidenceScore ?? item.popularityConfidenceScore, 0.65),
        canonicalCertaintyScore: clamp01(source.canonicalCertaintyScore ?? item.canonicalCertaintyScore, 0.72),
        duplicateConfidenceScore: clamp01(source.duplicateConfidenceScore ?? item.duplicateConfidenceScore, 0.5),
        seoQualityScore: clamp01(source.seoQualityScore ?? item.seoQualityScore, 0.6),
        crawlDepthLimit: Number(source.crawlDepthLimit ?? item.crawlDepthLimit) || 4,
        indexable: typeof source.indexable === 'boolean' ? source.indexable : undefined,
        lastAuditAt: source.lastAuditAt instanceof Date ? source.lastAuditAt : undefined,
    };
};

const toTimestamp = (value: unknown): number => {
    if (value instanceof Date) return value.getTime();
    if (typeof value === 'string' || typeof value === 'number') {
        const time = new Date(value).getTime();
        return Number.isFinite(time) ? time : 0;
    }
    return 0;
};

const daysSince = (value: unknown, now = Date.now()): number => {
    const timestamp = toTimestamp(value);
    if (!timestamp) return Number.POSITIVE_INFINITY;
    return Math.max(0, Math.floor((now - timestamp) / 86_400_000));
};

export function scoreModeratorTrust(params: {
    approvedActions?: number;
    reversedActions?: number;
    duplicateApprovals?: number;
    aliasApprovals?: number;
    synonymApprovals?: number;
    conflictWarnings?: number;
}): number {
    const approved = Math.max(0, Number(params.approvedActions ?? 0));
    const reversed = Math.max(0, Number(params.reversedActions ?? 0));
    const duplicateApprovals = Math.max(0, Number(params.duplicateApprovals ?? 0));
    const aliasApprovals = Math.max(0, Number(params.aliasApprovals ?? 0));
    const synonymApprovals = Math.max(0, Number(params.synonymApprovals ?? 0));
    const conflicts = Math.max(0, Number(params.conflictWarnings ?? 0));
    const sampleConfidence = Math.min(0.2, approved / 250);
    const reversalPenalty = approved > 0 ? Math.min(0.35, reversed / Math.max(approved, 1)) : 0;
    const enrichmentSignal = Math.min(0.15, (duplicateApprovals + aliasApprovals + synonymApprovals) / 300);
    const conflictPenalty = Math.min(0.25, conflicts / 100);
    return clamp01(0.62 + sampleConfidence + enrichmentSignal - reversalPenalty - conflictPenalty, 0.62);
}

export function scorePopularityConfidence(params: {
    usageCount?: unknown;
    uniqueUsers?: unknown;
    windowCount?: unknown;
    repeatedQueryCount?: unknown;
    moderatorTrustScore?: unknown;
}): number {
    const usageCount = Math.max(0, Number(params.usageCount ?? 0));
    const uniqueUsers = Math.max(0, Number(params.uniqueUsers ?? 0));
    const windowCount = Math.max(0, Number(params.windowCount ?? 0));
    const repeatedQueryCount = Math.max(0, Number(params.repeatedQueryCount ?? 0));
    const moderatorTrust = clamp01(params.moderatorTrustScore, 0.65);
    const diversity = usageCount > 0 ? Math.min(1, uniqueUsers / Math.max(usageCount, 1)) : 0.6;
    const burstPenalty = windowCount > 0 ? Math.min(0.45, repeatedQueryCount / Math.max(windowCount, 1)) : 0;
    const volumeConfidence = Math.min(0.2, Math.log10(usageCount + 1) / 8);
    const confidence = 0.42 + (diversity * 0.25) + (moderatorTrust * 0.18) + volumeConfidence - burstPenalty;
    if (confidence < 0.35 || burstPenalty > 0.3) telemetry.popularityAnomalies++;
    return clamp01(confidence, 0.55);
}

export function applyTrustAgingGovernance(params: {
    trustScore?: unknown;
    aliasLastReviewedAt?: unknown;
    synonymLastReviewedAt?: unknown;
    transliterationLastReviewedAt?: unknown;
    moderatorLastActiveAt?: unknown;
    now?: Date;
}): TrustAgingDecision {
    const now = params.now?.getTime() ?? Date.now();
    const baseTrust = clamp01(params.trustScore, 0.7);
    const aliasAge = daysSince(params.aliasLastReviewedAt, now);
    const synonymAge = daysSince(params.synonymLastReviewedAt, now);
    const transliterationAge = daysSince(params.transliterationLastReviewedAt, now);
    const moderatorInactiveAge = daysSince(params.moderatorLastActiveAt, now);
    const staleAlias = aliasAge > TRUST_REVIEW_AGE_DAYS;
    const staleSynonym = synonymAge > TRUST_REVIEW_AGE_DAYS;
    const outdatedTransliteration = transliterationAge > TRUST_REVIEW_AGE_DAYS;
    const inactiveModeratorDecay = moderatorInactiveAge > MODERATOR_INACTIVE_DECAY_DAYS;
    const reasons: string[] = [];
    let decay = 0;

    if (staleAlias) { decay += Math.min(0.18, (aliasAge - TRUST_REVIEW_AGE_DAYS) / 1200); reasons.push('stale_alias_review'); }
    if (staleSynonym) { decay += Math.min(0.16, (synonymAge - TRUST_REVIEW_AGE_DAYS) / 1400); reasons.push('stale_synonym_review'); }
    if (outdatedTransliteration) { decay += Math.min(0.18, (transliterationAge - TRUST_REVIEW_AGE_DAYS) / 1200); reasons.push('outdated_transliteration_review'); }
    if (inactiveModeratorDecay) { decay += Math.min(0.22, (moderatorInactiveAge - MODERATOR_INACTIVE_DECAY_DAYS) / 900); reasons.push('inactive_moderator_decay'); }

    const adjustedTrustScore = clamp01(baseTrust - decay, baseTrust);
    const reviewRequired = reasons.length > 0 || adjustedTrustScore < 0.45;
    if (reviewRequired) telemetry.trustAgingReviews++;
    return { adjustedTrustScore, reviewRequired, staleAlias, staleSynonym, outdatedTransliteration, inactiveModeratorDecay, reasons };
}


export { getTrustSignals, clamp01 };
