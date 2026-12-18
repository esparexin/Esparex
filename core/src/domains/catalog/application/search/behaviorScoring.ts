import type { SearchSatisfactionScore, BehavioralAnomalyScore } from './types';
import { isSuspiciousQueryPattern } from './transliteration';
import { telemetry } from './telemetry';
import { clamp01 } from './trustScoring';

export function scoreSearchSatisfaction(params: {
    impressions?: unknown;
    clicks?: unknown;
    autocompleteSelections?: unknown;
    abandonments?: unknown;
    refinements?: unknown;
    zeroResults?: unknown;
    zeroResultRecoveries?: unknown;
    duplicateFrustrations?: unknown;
    transliterationCorrections?: unknown;
    lowConfidenceTransliterations?: unknown;
}): SearchSatisfactionScore {
    const impressions = Math.max(1, Number(params.impressions ?? 1));
    const clicks = Math.max(0, Number(params.clicks ?? 0));
    const autocompleteSelections = Math.max(0, Number(params.autocompleteSelections ?? 0));
    const abandonments = Math.max(0, Number(params.abandonments ?? 0));
    const refinements = Math.max(0, Number(params.refinements ?? 0));
    const zeroResults = Math.max(0, Number(params.zeroResults ?? 0));
    const zeroResultRecoveries = Math.max(0, Number(params.zeroResultRecoveries ?? 0));
    const duplicateFrustrations = Math.max(0, Number(params.duplicateFrustrations ?? 0));
    const transliterationCorrections = Math.max(0, Number(params.transliterationCorrections ?? 0));
    const lowConfidenceTransliterations = Math.max(0, Number(params.lowConfidenceTransliterations ?? 0));
    const reasons: string[] = [];

    const ctr = Math.min(1, clicks / impressions);
    const autocompleteRate = Math.min(1, autocompleteSelections / impressions);
    const abandonmentRate = Math.min(1, abandonments / impressions);
    const refinementRate = Math.min(1, refinements / impressions);
    const zeroResultRate = Math.min(1, zeroResults / impressions);
    const recoveryRate = zeroResults > 0 ? Math.min(1, zeroResultRecoveries / zeroResults) : 1;
    const duplicateFrustrationRate = Math.min(1, duplicateFrustrations / impressions);
    const transliterationCorrectionRate = Math.min(1, transliterationCorrections / impressions);
    const lowConfidenceTransliterationRate = Math.min(1, lowConfidenceTransliterations / impressions);

    if (abandonmentRate > 0.35) reasons.push('high_abandonment');
    if (refinementRate > 0.45) reasons.push('high_refinement');
    if (duplicateFrustrationRate > 0.1) reasons.push('duplicate_dissatisfaction');
    if (lowConfidenceTransliterationRate > 0.1) reasons.push('low_confidence_transliteration_corrections');
    if (zeroResultRate > 0.2 && recoveryRate < 0.5) reasons.push('poor_zero_result_recovery');

    const searchSatisfactionScore = clamp01(0.58 + (ctr * 0.28) + (recoveryRate * 0.1) - (abandonmentRate * 0.32) - (refinementRate * 0.18) - (duplicateFrustrationRate * 0.28), 0.55);
    const rankingQualityScore = clamp01(0.6 + (ctr * 0.22) - (refinementRate * 0.2) - (duplicateFrustrationRate * 0.3) - (zeroResultRate * 0.16), 0.6);
    const autocompleteConfidenceScore = clamp01(0.55 + (autocompleteRate * 0.28) + (transliterationCorrectionRate * 0.06) - (abandonmentRate * 0.18) - (lowConfidenceTransliterationRate * 0.2), 0.55);
    const queryFrustrationScore = clamp01((abandonmentRate * 0.36) + (refinementRate * 0.26) + (duplicateFrustrationRate * 0.24) + (zeroResultRate * 0.18) + (lowConfidenceTransliterationRate * 0.16), 0);

    telemetry.satisfactionScoreTotal += searchSatisfactionScore;
    telemetry.rankingQualityScoreTotal += rankingQualityScore;
    telemetry.autocompleteConfidenceScoreTotal += autocompleteConfidenceScore;
    telemetry.queryFrustrationScoreTotal += queryFrustrationScore;

    return { searchSatisfactionScore, rankingQualityScore, autocompleteConfidenceScore, queryFrustrationScore, reasons };
}

export function detectBehavioralAnomaly(params: {
    query: string;
    sessionKey?: string;
    impressions?: unknown;
    clicks?: unknown;
    uniqueUsers?: unknown;
    autocompleteSelections?: unknown;
    repeatedQueryCount?: unknown;
    transliterationCorrections?: unknown;
}): BehavioralAnomalyScore {
    const impressions = Math.max(1, Number(params.impressions ?? 1));
    const clicks = Math.max(0, Number(params.clicks ?? 0));
    const uniqueUsers = Math.max(0, Number(params.uniqueUsers ?? 0));
    const autocompleteSelections = Math.max(0, Number(params.autocompleteSelections ?? 0));
    const repeatedQueryCount = Math.max(0, Number(params.repeatedQueryCount ?? 0));
    const transliterationCorrections = Math.max(0, Number(params.transliterationCorrections ?? 0));
    const reasons: string[] = [];
    let anomalyConfidence = 0;

    const clickConcentration = clicks > 0 ? 1 - Math.min(1, uniqueUsers / clicks) : 0;
    const repeatedRate = Math.min(1, repeatedQueryCount / impressions);
    const autocompleteSelectionRate = Math.min(1, autocompleteSelections / impressions);
    const correctionRate = Math.min(1, transliterationCorrections / impressions);

    if (isSuspiciousQueryPattern(params.query)) { anomalyConfidence += 0.25; reasons.push('suspicious_query_pattern'); }
    if (clickConcentration > 0.7 && clicks >= 10) { anomalyConfidence += 0.28; reasons.push('low_quality_click_concentration'); }
    if (repeatedRate > 0.5) { anomalyConfidence += 0.22; reasons.push('suspicious_query_amplification'); }
    if (autocompleteSelectionRate > 0.85 && repeatedRate > 0.35) { anomalyConfidence += 0.18; reasons.push('autocomplete_spam_behavior'); }
    if (correctionRate > 0.35) { anomalyConfidence += 0.16; reasons.push('transliteration_abuse_pattern'); }

    const finalConfidence = clamp01(anomalyConfidence, 0);
    if (finalConfidence >= 0.45) telemetry.behaviorAnomalySignals++;
    return {
        anomalyConfidence: finalConfidence,
        suspiciousRankingSuppression: finalConfidence >= 0.62,
        autocompletePoisoningRisk: clamp01((autocompleteSelectionRate * 0.35) + (repeatedRate * 0.35) + (finalConfidence * 0.3), 0),
        reasons,
    };
}
