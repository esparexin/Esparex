import type { RankingReplayResult, MetricIntegrityScore, ExperimentQualityScore, BehavioralAnomalyScore } from './types';
import { telemetry } from './telemetry';
import { clamp01 } from './trustScoring';

export function scoreMetricIntegrity(params: {
    impressions?: unknown;
    clicks?: unknown;
    uniqueUsers?: unknown;
    repeatedQueryCount?: unknown;
    anomaly?: BehavioralAnomalyScore;
    moderatorTrustScore?: unknown;
    satisfactionScore?: unknown;
}): MetricIntegrityScore {
    const impressions = Math.max(1, Number(params.impressions ?? 1));
    const clicks = Math.max(0, Number(params.clicks ?? 0));
    const uniqueUsers = Math.max(0, Number(params.uniqueUsers ?? 0));
    const repeatedQueryCount = Math.max(0, Number(params.repeatedQueryCount ?? 0));
    const moderatorTrust = clamp01(params.moderatorTrustScore, 0.65);
    const satisfaction = clamp01(params.satisfactionScore, 0.6);
    const rawCtr = Math.min(1, clicks / impressions);
    const userDiversity = clicks > 0 ? Math.min(1, uniqueUsers / clicks) : 0.8;
    const repeatedRate = Math.min(1, repeatedQueryCount / impressions);
    const anomalyConfidence = params.anomaly?.anomalyConfidence ?? 0;
    const manipulationRisk = clamp01((1 - userDiversity) * 0.34 + repeatedRate * 0.28 + anomalyConfidence * 0.38, 0);
    const trustWeightedCtr = clamp01(rawCtr * (0.45 + moderatorTrust * 0.35 + userDiversity * 0.2), 0);
    const anomalyAdjustedEngagement = clamp01((trustWeightedCtr * 0.7 + satisfaction * 0.3) * (1 - Math.min(0.8, manipulationRisk)), 0);
    const integrityScore = clamp01(0.72 + (moderatorTrust * 0.14) + (userDiversity * 0.12) - (repeatedRate * 0.2) - (anomalyConfidence * 0.34), 0.6);
    const reasons: string[] = [];

    if (userDiversity < 0.35) reasons.push('low_user_diversity_clicks');
    if (repeatedRate > 0.45) reasons.push('query_spam_loop_risk');
    if (anomalyConfidence >= 0.45) reasons.push('anomaly_adjusted_metric');
    if (manipulationRisk >= 0.5) reasons.push('behavior_metric_abuse_risk');

    telemetry.metricIntegrityScoreTotal += integrityScore;
    if (reasons.length > 0) telemetry.metricIntegritySignals++;
    return { integrityScore, trustWeightedCtr, anomalyAdjustedEngagement, manipulationRisk, reasons };
}

export function evaluateExperimentQuality(params: {
    replay?: RankingReplayResult;
    fairnessQualityScore?: unknown;
    baselineFairnessQualityScore?: unknown;
    transliterationQualityScore?: unknown;
    baselineTransliterationQualityScore?: unknown;
    canonicalOverrideScore?: unknown;
    baselineCanonicalOverrideScore?: unknown;
    sampleSize?: unknown;
}): ExperimentQualityScore {
    const sampleSize = Math.max(0, Number(params.sampleSize ?? 0));
    const replayValidated = params.replay ? !params.replay.regressionDetected : false;
    const fairnessScore = clamp01(params.fairnessQualityScore, 0.6);
    const baselineFairness = clamp01(params.baselineFairnessQualityScore, fairnessScore);
    const transliterationScore = clamp01(params.transliterationQualityScore ?? params.replay?.transliterationQualityScore, 0.6);
    const baselineTransliteration = clamp01(params.baselineTransliterationQualityScore, transliterationScore);
    const canonicalScore = clamp01(params.canonicalOverrideScore ?? params.replay?.canonicalOverrideScore, 0.7);
    const baselineCanonical = clamp01(params.baselineCanonicalOverrideScore, canonicalScore);
    const fairnessRegressionDetected = fairnessScore < baselineFairness - 0.08;
    const transliterationRegressionDetected = transliterationScore < baselineTransliteration - 0.1;
    const canonicalRegressionDetected = canonicalScore < baselineCanonical - 0.08;
    const sampleConfidence = Math.min(0.18, Math.log10(sampleSize + 1) / 8);
    const regressionPenalty = [fairnessRegressionDetected, transliterationRegressionDetected, canonicalRegressionDetected, params.replay?.regressionDetected === true].filter(Boolean).length * 0.18;
    const experimentConfidenceScore = clamp01(0.58 + sampleConfidence + (replayValidated ? 0.14 : -0.12) - regressionPenalty, 0.55);
    const rollbackRequired = experimentConfidenceScore < 0.52 || fairnessRegressionDetected || canonicalRegressionDetected || params.replay?.regressionDetected === true;
    const reasons: string[] = [];

    if (!replayValidated) reasons.push('replay_validation_missing_or_failed');
    if (fairnessRegressionDetected) reasons.push('fairness_regression_detected');
    if (transliterationRegressionDetected) reasons.push('transliteration_regression_detected');
    if (canonicalRegressionDetected) reasons.push('canonical_regression_detected');
    if (sampleSize < 100) reasons.push('low_experiment_sample_confidence');

    telemetry.experimentQualityEvaluations++;
    telemetry.experimentConfidenceScoreTotal += experimentConfidenceScore;
    if (fairnessRegressionDetected || canonicalRegressionDetected) telemetry.replayRegressions++;

    return { experimentConfidenceScore, replayValidated, fairnessRegressionDetected, transliterationRegressionDetected, canonicalRegressionDetected, rollbackRequired, guardrails: ['replay_backed_validation', 'fairness_regression_blocking', 'transliteration_regression_detection', 'canonical_regression_protection', 'rollback_on_quality_drop'], reasons };
}
