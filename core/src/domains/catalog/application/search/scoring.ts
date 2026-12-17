import type { MarketplaceIntentScore, MarketplaceIntentType, RelevanceEvaluationScore, RankingReplayResult, SearchSatisfactionScore, SearchQualityScore, FairnessRankingScore, BehavioralAnomalyScore, RankingIntelligenceInsight } from './types';
import { normalizeCatalogSearchText, compact, getTransliterationConfidence } from './transliteration';
import { telemetry } from './telemetry';
import { clamp01, getTrustSignals } from './trustScoring';

export const fieldWeights: Record<string, number> = {
    canonicalName: 1000,
    slug: 900,
    hierarchyPath: 850,
    displayName: 760,
    name: 740,
    aliases: 520,
    synonyms: 420,
};

const MIN_ALIAS_TRUST_FOR_RANKING = 0.35;
const MIN_SYNONYM_TRUST_FOR_RANKING = 0.3;

export function scoreCatalogSearchQuality(item: Record<string, unknown>, search: string, searchFields: string[]): SearchQualityScore {
    const trust = getTrustSignals(item);
    const normalizedQuery = normalizeCatalogSearchText(search);
    const queryCompact = compact(normalizedQuery);
    const canonicalValue = normalizeCatalogSearchText(String(item.canonicalName ?? ''));
    const slugCompact = compact(String(item.slug ?? ''));
    const reasons: string[] = [];

    let bestTransliteration = 0;
    let aliasMatch = false;
    let synonymMatch = false;
    let canonicalMatch = false;
    let fieldMatchScore = 0;

    for (const field of searchFields) {
        const normalizedValue = normalizeCatalogSearchText(String(item[field] ?? ''));
        if (!normalizedValue) continue;
        const valueCompact = compact(normalizedValue);
        const transliterationConfidence = getTransliterationConfidence(search, normalizedValue);
        bestTransliteration = Math.max(bestTransliteration, transliterationConfidence);
        if (normalizedValue === normalizedQuery || (queryCompact && valueCompact === queryCompact)) {
            fieldMatchScore += fieldWeights[field] ?? 50;
            if (field === 'canonicalName' || field === 'slug') canonicalMatch = true;
            if (field === 'aliases') aliasMatch = true;
            if (field === 'synonyms') synonymMatch = true;
        } else if (normalizedValue.includes(normalizedQuery) || (queryCompact && valueCompact.includes(queryCompact))) {
            fieldMatchScore += Math.floor((fieldWeights[field] ?? 50) / 2);
            if (field === 'aliases') aliasMatch = true;
            if (field === 'synonyms') synonymMatch = true;
        }
    }

    if (canonicalValue === normalizedQuery || (queryCompact && slugCompact === queryCompact)) canonicalMatch = true;

    const aliasTrust = (trust.aliasTrustScore ?? 0.62) * (trust.aliasApprovalConfidence ?? 0.6);
    const synonymTrust = (trust.synonymTrustScore ?? 0.58) * (trust.synonymApprovalConfidence ?? 0.55);
    const canonicalCertainty = clamp01((trust.canonicalCertaintyScore ?? 0.72) + (canonicalMatch ? 0.2 : 0) - (aliasMatch && aliasTrust < MIN_ALIAS_TRUST_FOR_RANKING ? 0.25 : 0), 0.68);
    const duplicateConfidence = clamp01(trust.duplicateConfidenceScore, 0.5);
    const popularityConfidence = clamp01(trust.popularityConfidenceScore, 0.65);
    const baseTrust = clamp01(((trust.catalogTrustScore ?? 0.72) + (trust.moderationReliabilityScore ?? 0.7) + canonicalCertainty) / 3, 0.7);
    let resultConfidence = clamp01((baseTrust * 0.55) + (bestTransliteration * 0.15) + (popularityConfidence * 0.1) + Math.min(0.2, fieldMatchScore / 4000), 0.62);

    if (aliasMatch && aliasTrust < MIN_ALIAS_TRUST_FOR_RANKING) { resultConfidence = Math.max(0, resultConfidence - 0.28); reasons.push('weak_alias_trust'); }
    if (synonymMatch && synonymTrust < MIN_SYNONYM_TRUST_FOR_RANKING) { resultConfidence = Math.max(0, resultConfidence - 0.2); reasons.push('weak_synonym_trust'); }
    if (bestTransliteration > 0 && bestTransliteration < 0.62) reasons.push('low_transliteration_confidence');
    if (canonicalMatch) reasons.push('canonical_match');

    const score = clamp01((resultConfidence * 0.5) + (canonicalCertainty * 0.25) + (baseTrust * 0.15) + ((1 - duplicateConfidence) * 0.1), 0.62);
    telemetry.resultConfidenceTotal += resultConfidence;
    telemetry.canonicalCertaintyTotal += canonicalCertainty;
    telemetry.duplicateConfidenceTotal += duplicateConfidence;

    return { score, canonicalCertainty, resultConfidence, duplicateConfidence, transliterationConfidence: bestTransliteration, aliasTrust, synonymTrust, popularityConfidence, reasons };
}

export function scoreFairnessAwareRanking(item: Record<string, unknown>, query: string, searchFields: string[]): FairnessRankingScore {
    const quality = scoreCatalogSearchQuality(item, query, searchFields);
    const usageCount = Math.max(0, Number(item.usageCount ?? item.searchUsageCount ?? item.popularityCount ?? 0) || 0);
    const popularityConcentration = clamp01(Math.log10(usageCount + 1) / 4, 0);
    const longTailEligible = usageCount <= 12 || (item.emergingBrand === true || item.longTailEligible === true || item.lowFrequency === true);
    const boundedPopularity = clamp01(quality.popularityConfidence * (1 - Math.min(0.45, popularityConcentration * 0.45)), 0.5);
    const longTailExposureScore = longTailEligible
        ? clamp01(0.58 + (quality.resultConfidence * 0.24) + ((1 - popularityConcentration) * 0.18), 0.58)
        : clamp01(0.48 + ((1 - popularityConcentration) * 0.12), 0.48);
    const explorationScore = longTailEligible
        ? clamp01(0.08 + (quality.canonicalCertainty * 0.08) + ((1 - quality.duplicateConfidence) * 0.08), 0)
        : clamp01(0.03 + ((1 - popularityConcentration) * 0.03), 0);
    const diversityScore = clamp01((longTailExposureScore * 0.45) + ((1 - popularityConcentration) * 0.3) + (quality.canonicalCertainty * 0.25), 0.55);
    const overfitRisk = clamp01((popularityConcentration * 0.5) + ((1 - boundedPopularity) * 0.2) + (quality.duplicateConfidence * 0.3), 0);
    const fairnessScore = clamp01((quality.score * 0.45) + (diversityScore * 0.28) + (longTailExposureScore * 0.17) + ((1 - overfitRisk) * 0.1), 0.58);
    const reasons: string[] = [];

    if (longTailEligible) reasons.push('long_tail_exposure_supported');
    if (usageCount > 1000) reasons.push('popularity_influence_bounded');
    if (explorationScore >= 0.12) reasons.push('controlled_exploration');
    if (overfitRisk >= 0.55) reasons.push('behavioral_overfit_risk');

    telemetry.fairnessEvaluations++;
    telemetry.fairnessQualityScoreTotal += fairnessScore;
    telemetry.diversityScoreTotal += diversityScore;
    telemetry.longTailExposureScoreTotal += longTailExposureScore;
    telemetry.popularityConcentrationScoreTotal += popularityConcentration;
    telemetry.behavioralOverfitRiskTotal += overfitRisk;
    if (longTailEligible) telemetry.longTailExposureAdjustments++;
    if (overfitRisk >= 0.55) telemetry.behavioralOverfitPreventions++;

    return { fairnessScore, diversityScore, longTailExposureScore, popularityBoundedScore: boundedPopularity, explorationScore, overfitRisk, reasons };
}

export function buildRankingIntelligenceInsights(params: { query: string; items: Array<Record<string, unknown>>; searchFields: string[]; behavioralAnomaly?: BehavioralAnomalyScore }): RankingIntelligenceInsight[] {
    const insights: RankingIntelligenceInsight[] = [];
    const seenLabels = new Map<string, string>();
    for (const item of params.items.slice(0, 20)) {
        const id = String(item._id ?? item.id ?? '');
        const label = normalizeCatalogSearchText(String(item.canonicalName ?? item.displayName ?? item.name ?? ''));
        const quality = scoreCatalogSearchQuality(item, params.query, params.searchFields);
        if (quality.resultConfidence < 0.42) {
            insights.push({ type: 'low_quality_result', severity: 'warning', confidence: clamp01(1 - quality.resultConfidence, 0.6), message: 'Result has low behavioral-quality confidence and should be reviewed before gaining ranking weight.', targetId: id });
        }
        if (quality.reasons.includes('weak_synonym_trust')) {
            insights.push({ type: 'synonym_quality_analysis', severity: 'warning', confidence: clamp01(1 - quality.synonymTrust, 0.6), message: 'Synonym match has weak approval confidence.', targetId: id });
        }
        if (quality.reasons.includes('low_transliteration_confidence')) {
            insights.push({ type: 'transliteration_quality_analysis', severity: 'warning', confidence: clamp01(1 - quality.transliterationConfidence, 0.6), message: 'Transliteration match needs review before stronger ranking influence.', targetId: id });
        }
        if (label) {
            const existingId = seenLabels.get(label);
            if (existingId && existingId !== id) {
                insights.push({ type: 'duplicate_ranking_warning', severity: 'critical', confidence: 0.86, message: 'Duplicate canonical labels appeared in the evaluated ranking set.', targetId: id });
            }
            seenLabels.set(label, id);
        }
    }
    if (params.behavioralAnomaly?.suspiciousRankingSuppression) {
        insights.push({ type: 'ranking_anomaly_suggestion', severity: 'critical', confidence: params.behavioralAnomaly.anomalyConfidence, message: 'Behavioral anomaly suggests suppressing popularity contribution for this query cohort.' });
    }
    return insights.slice(0, 10);
}

export * from './trustScoring';
export function classifyMarketplaceIntent(params: {
    query: string;
    categorySlug?: string;
    brandSlug?: string;
    listingType?: string;
    pathSegments?: string[];
}): MarketplaceIntentScore {
    const normalized = normalizeCatalogSearchText(params.query);
    const signals: string[] = [];
    let intent: MarketplaceIntentType = 'unknown';
    let confidence = 0.35;

    if (/\b(buy|price|used|new|sale|for sale)\b/.test(normalized) || params.listingType === 'ad') { intent = 'buyer'; confidence += 0.28; signals.push('buyer_terms'); }
    if (/\b(sell|post|dealer|inventory)\b/.test(normalized)) { intent = 'seller'; confidence += 0.25; signals.push('seller_terms'); }
    if (/\b(repair|service|fix|technician|screen replacement)\b/.test(normalized) || params.listingType === 'service') { intent = 'repair'; confidence += 0.3; signals.push('repair_terms'); }
    if (/\b(spare|part|battery|display|screen|compatible|compatibility)\b/.test(normalized) || params.listingType === 'spare_part') { intent = 'spare_part_compatibility'; confidence += 0.32; signals.push('compatibility_terms'); }
    if (params.brandSlug || /\b(apple|samsung|vivo|oppo|oneplus|mi|xiaomi)\b/.test(normalized)) { if (intent === 'unknown') intent = 'brand_preference'; confidence += 0.12; signals.push('brand_signal'); }
    if ((params.pathSegments?.length ?? 0) >= 2 || params.categorySlug) { if (intent === 'unknown') intent = 'hierarchy_navigation'; confidence += 0.12; signals.push('hierarchy_signal'); }

    return { intent, confidence: clamp01(confidence, 0.35), signals };
}

export * from './behaviorScoring';
export * from './rankingEvaluation';

export function evaluateRelevanceScience(params: { replay?: RankingReplayResult; satisfaction?: SearchSatisfactionScore; rankedItems?: Array<Record<string, unknown>>; query: string; searchFields: string[] }): RelevanceEvaluationScore {
    const rankedItems = params.rankedItems ?? [];
    const fairnessScores = rankedItems.slice(0, 10).map((item) => scoreFairnessAwareRanking(item, params.query, params.searchFields));
    const rankingQualityScore = clamp01(0.62 + Math.max(-0.25, Math.min(0.25, params.replay?.rankingQualityDelta ?? 0)) + ((params.satisfaction?.rankingQualityScore ?? 0.6) - 0.6) * 0.3, 0.62);
    const fairnessQualityScore = fairnessScores.length > 0 ? fairnessScores.reduce((sum, s) => sum + s.fairnessScore, 0) / fairnessScores.length : 0.6;
    const transliterationQualityScore = clamp01(params.replay?.transliterationQualityScore ?? 0.6, 0.6);
    const duplicateSuppressionQualityScore = params.replay?.duplicateSuppressionPassed === false ? 0.35 : 0.82;
    const autocompleteUsefulnessScore = clamp01(params.satisfaction?.autocompleteConfidenceScore ?? 0.6, 0.6);
    const satisfactionBenchmarkScore = clamp01(params.satisfaction?.searchSatisfactionScore ?? 0.6, 0.6);
    const reasons: string[] = [];

    if (rankingQualityScore < 0.5) reasons.push('ranking_quality_below_benchmark');
    if (fairnessQualityScore < 0.55) reasons.push('fairness_quality_below_benchmark');
    if (duplicateSuppressionQualityScore < 0.5) reasons.push('duplicate_suppression_quality_failed');
    if (transliterationQualityScore < 0.5) reasons.push('transliteration_quality_below_benchmark');

    return { rankingQualityScore, fairnessQualityScore, transliterationQualityScore, duplicateSuppressionQualityScore, autocompleteUsefulnessScore, satisfactionBenchmarkScore, reasons };
}
