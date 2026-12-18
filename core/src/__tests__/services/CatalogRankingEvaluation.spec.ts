import {
    buildAdaptiveAutocompleteSuggestions,
    buildRankingExperimentDecision,
    buildRankingIntelligenceInsights,
    evaluateExperimentQuality,
    evaluateRelevanceScience,
    detectBehavioralAnomaly,
    explainRankingDecision,
    replayRankingEvaluation,
    scoreFairnessAwareRanking,
    scoreMetricIntegrity,
    scoreSearchSatisfaction,
} from '../../domains/catalog/application/services/CatalogSearchGovernanceService';

describe('CatalogSearchGovernanceService', () => {
    it('replays rankings offline using the existing ranking authority', () => {
        const baselineItems = [
            { _id: 'old-1', canonicalName: 'iPhone Cover', slug: 'iphone-cover', aliases: ['iphone screen'] },
            { _id: 'canonical-screen', canonicalName: 'iPhone Screen', slug: 'iphone-screen', aliases: [] },
        ];
        const candidateItems = [
            {
                _id: 'canonical-screen',
                canonicalName: 'iPhone Screen',
                slug: 'iphone-screen',
                aliases: [],
                marketplaceTrust: { catalogTrustScore: 0.9, canonicalCertaintyScore: 0.95 },
            },
            {
                _id: 'old-1',
                canonicalName: 'iPhone Cover',
                slug: 'iphone-cover',
                aliases: ['iphone screen'],
                marketplaceTrust: { aliasTrustScore: 0.1, aliasApprovalConfidence: 0.1 },
            },
        ];

        const replay = replayRankingEvaluation({
            query: 'iphone screen',
            searchFields: ['canonicalName', 'slug', 'aliases'],
            baselineItems,
            candidateItems,
            expectedClickedIds: ['canonical-screen'],
            expectedCanonicalIds: ['canonical-screen'],
            autocomplete: true,
        });

        expect(replay.candidateTopIds[0]).toBe('canonical-screen');
        expect(replay.duplicateSuppressionPassed).toBe(true);
        expect(replay.regressionDetected).toBe(false);
    });

    it('builds adaptive autocomplete suggestions with intent and behavior weights', () => {
        const suggestions = buildAdaptiveAutocompleteSuggestions({
            query: 'screen replacement',
            searchFields: ['canonicalName', 'slug', 'aliases'],
            intent: { intent: 'repair', confidence: 0.8, signals: ['repair_terms'] },
            behaviorWeights: { repair: 0.95 },
            items: [
                { _id: 'case', canonicalName: 'Phone Case', slug: 'phone-case', aliases: ['screen replacement'] },
                { _id: 'repair', canonicalName: 'Screen Replacement', slug: 'screen-replacement-repair', aliases: [] },
            ],
            limit: 2,
        });

        expect(suggestions[0]._id).toBe('repair');
    });

    it('adds explainable ranking reasons without exposing raw scoring formulas', () => {
        const explanation = explainRankingDecision(
            {
                _id: 'screen-1',
                canonicalName: 'iPhone Screen',
                slug: 'iphone-screen',
                aliases: ['ఐఫోన్ screen'],
                usageCount: 3,
                marketplaceTrust: {
                    catalogTrustScore: 0.86,
                    canonicalCertaintyScore: 0.92,
                    transliterationTrustScore: 0.72,
                    duplicateConfidenceScore: 0.1,
                },
            },
            'iphone screen',
            ['canonicalName', 'slug', 'aliases'],
            { variantGrouped: true }
        );

        expect(explanation.reasons).toContain('canonical_match');
        expect(explanation.confidenceSummary.resultConfidence).toBeGreaterThan(0.6);
        expect(explanation.canonicalOverrideExplanation).toContain('Canonical lineage');
        expect(explanation.variantGroupingExplanation).toContain('canonical parent');
    });

    it('supports long-tail fairness scoring while bounding popularity influence', () => {
        const niche = scoreFairnessAwareRanking(
            {
                _id: 'rare-part',
                canonicalName: 'OnePlus 7T Pro McLaren charging flex cable',
                slug: 'oneplus-7t-pro-mclaren-charging-flex-cable',
                usageCount: 1,
                longTailEligible: true,
                marketplaceTrust: { catalogTrustScore: 0.82, canonicalCertaintyScore: 0.9, popularityConfidenceScore: 0.2 },
            },
            'oneplus 7t pro mclaren flex cable',
            ['canonicalName', 'slug']
        );
        const dominant = scoreFairnessAwareRanking(
            {
                _id: 'dominant',
                canonicalName: 'iPhone',
                slug: 'iphone',
                usageCount: 50_000,
                marketplaceTrust: { catalogTrustScore: 0.9, canonicalCertaintyScore: 0.92, popularityConfidenceScore: 0.95 },
            },
            'iphone',
            ['canonicalName', 'slug']
        );

        expect(niche.reasons).toContain('long_tail_exposure_supported');
        expect(niche.explorationScore).toBeGreaterThan(0.1);
        expect(dominant.reasons).toContain('popularity_influence_bounded');
        expect(dominant.popularityBoundedScore).toBeLessThan(0.95);
    });

    it('mixes autocomplete suggestions to avoid lineage homogenization', () => {
        const suggestions = buildAdaptiveAutocompleteSuggestions({
            query: 'iphone screen',
            searchFields: ['canonicalName', 'slug', 'aliases'],
            items: [
                { _id: 'v1', canonicalName: 'iPhone Screen Black', slug: 'iphone-screen-black', parentModelId: 'iphone', usageCount: 500 },
                { _id: 'v2', canonicalName: 'iPhone Screen Blue', slug: 'iphone-screen-blue', parentModelId: 'iphone', usageCount: 450 },
                { _id: 'v3', canonicalName: 'iPhone Screen Gold', slug: 'iphone-screen-gold', parentModelId: 'iphone', usageCount: 430 },
                { _id: 'repair', canonicalName: 'iPhone Screen Repair Kit', slug: 'iphone-screen-repair-kit', parentModelId: 'repair-kit', usageCount: 2, longTailEligible: true },
            ],
            limit: 3,
        });

        expect(suggestions.map((item) => item._id)).toContain('repair');
        expect(suggestions.filter((item) => item.parentModelId === 'iphone')).toHaveLength(1);
    });

    it('scores metric integrity with anomaly-adjusted and trust-weighted engagement', () => {
        const anomaly = detectBehavioralAnomaly({
            query: 'iphone screen',
            impressions: 100,
            clicks: 80,
            uniqueUsers: 2,
            repeatedQueryCount: 70,
        });
        const integrity = scoreMetricIntegrity({
            impressions: 100,
            clicks: 80,
            uniqueUsers: 2,
            repeatedQueryCount: 70,
            anomaly,
            moderatorTrustScore: 0.6,
            satisfactionScore: 0.7,
        });

        expect(integrity.manipulationRisk).toBeGreaterThan(0.4);
        expect(integrity.reasons).toEqual(expect.arrayContaining(['low_user_diversity_clicks', 'query_spam_loop_risk']));
        expect(integrity.anomalyAdjustedEngagement).toBeLessThan(integrity.trustWeightedCtr);
    });

    it('guards ranking experiments with deterministic buckets and canonical guardrails', () => {
        const decision = buildRankingExperimentDecision({
            experimentKey: 'trust-weight-tuning',
            subjectKey: 'query:iphone',
            enabled: true,
            treatmentWeight: 0.5,
        });

        expect(['control', 'treatment']).toContain(decision.bucket);
        expect(decision.guardrails).toEqual(expect.arrayContaining([
            'canonical_lineage_authority_required',
            'moderator_trust_must_not_be_overridden',
            'fairness_regression_blocking',
        ]));
    });

    it('evaluates experiment quality with replay and fairness rollback guardrails', () => {
        const replay = replayRankingEvaluation({
            query: 'iphone screen',
            searchFields: ['canonicalName', 'slug'],
            baselineItems: [{ _id: 'canonical', canonicalName: 'iPhone Screen', slug: 'iphone-screen' }],
            candidateItems: [{ _id: 'off', canonicalName: 'Phone Case', slug: 'phone-case' }],
            expectedCanonicalIds: ['canonical'],
        });
        const quality = evaluateExperimentQuality({
            replay,
            baselineFairnessQualityScore: 0.82,
            fairnessQualityScore: 0.6,
            sampleSize: 80,
        });

        expect(quality.rollbackRequired).toBe(true);
        expect(quality.reasons).toEqual(expect.arrayContaining(['fairness_regression_detected']));
        expect(quality.guardrails).toContain('rollback_on_quality_drop');
    });

    it('produces offline relevance science metrics without changing live ranking', () => {
        const satisfaction = scoreSearchSatisfaction({
            impressions: 20,
            clicks: 8,
            autocompleteSelections: 5,
            abandonments: 1,
        });
        const evaluation = evaluateRelevanceScience({
            query: 'iphone screen',
            searchFields: ['canonicalName', 'slug'],
            satisfaction,
            rankedItems: [
                { _id: 'canonical', canonicalName: 'iPhone Screen', slug: 'iphone-screen', usageCount: 10 },
                { _id: 'long-tail', canonicalName: 'iPhone XS Max OLED Screen', slug: 'iphone-xs-max-oled-screen', usageCount: 1 },
            ],
        });

        expect(evaluation.rankingQualityScore).toBeGreaterThan(0.6);
        expect(evaluation.fairnessQualityScore).toBeGreaterThan(0.55);
        expect(evaluation.duplicateSuppressionQualityScore).toBeGreaterThan(0.8);
    });

    it('generates AI-ready ranking insights without mutating rank output', () => {
        const anomaly = detectBehavioralAnomaly({
            query: 'casinooooo iphone',
            impressions: 100,
            clicks: 30,
            uniqueUsers: 1,
            repeatedQueryCount: 80,
            autocompleteSelections: 90,
        });
        const insights = buildRankingIntelligenceInsights({
            query: 'iphone',
            searchFields: ['canonicalName', 'slug', 'aliases', 'synonyms'],
            behavioralAnomaly: anomaly,
            items: [
                { _id: 'a', canonicalName: 'iPhone', slug: 'iphone', aliases: [], marketplaceTrust: { catalogTrustScore: 0.9 } },
                { _id: 'b', canonicalName: 'iPhone', slug: 'iphone-copy', aliases: ['iphone'], marketplaceTrust: { aliasTrustScore: 0.1, aliasApprovalConfidence: 0.1 } },
            ],
        });

        expect(insights.map((insight) => insight.type)).toEqual(expect.arrayContaining([
            'duplicate_ranking_warning',
            'ranking_anomaly_suggestion',
        ]));
    });
});
