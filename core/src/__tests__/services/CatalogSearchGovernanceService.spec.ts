import {
    applyTrustAgingGovernance,
    buildModerationIntelligenceHints,
    classifyMarketplaceIntent,
    detectBehavioralAnomaly,
    detectDuplicateCandidates,
    evaluateSeoCrawlDecision,
    getCatalogSearchTelemetrySnapshot,
    rankCatalogSearchResults,
    recordBehavioralSearchTelemetry,
    scoreCatalogSearchQuality,
    scoreSearchSatisfaction,
    scorePopularityConfidence,
    shouldSuppressAutocomplete,
} from '../../domains/catalog/application/services/CatalogSearchGovernanceService';

describe('CatalogSearchGovernanceService', () => {
    it('prefers trusted canonical lineage over weak alias matches', () => {
        const items = [
            {
                _id: 'weak-alias',
                canonicalName: 'Galaxy Case',
                displayName: 'Galaxy Case',
                slug: 'galaxy-case',
                aliases: ['iphone'],
                marketplaceTrust: {
                    catalogTrustScore: 0.42,
                    aliasTrustScore: 0.1,
                    aliasApprovalConfidence: 0.1,
                    canonicalCertaintyScore: 0.4,
                    popularityConfidenceScore: 0.2,
                },
                usageCount: 5000,
            },
            {
                _id: 'canonical',
                canonicalName: 'iPhone',
                displayName: 'iPhone',
                slug: 'iphone',
                aliases: [],
                marketplaceTrust: {
                    catalogTrustScore: 0.88,
                    aliasTrustScore: 0.8,
                    aliasApprovalConfidence: 0.8,
                    canonicalCertaintyScore: 0.92,
                    popularityConfidenceScore: 0.72,
                },
                usageCount: 1,
            },
        ];

        const ranked = rankCatalogSearchResults(items, 'iphone', ['canonicalName', 'slug', 'aliases'], undefined, {
            autocomplete: true,
            collapseVariants: true,
        });

        expect(ranked[0]._id).toBe('canonical');
        expect(ranked).toHaveLength(1);
    });

    it('returns search quality confidence components for catalog intelligence', () => {
        const quality = scoreCatalogSearchQuality(
            {
                canonicalName: 'Samsung',
                slug: 'samsung',
                marketplaceTrust: {
                    catalogTrustScore: 0.9,
                    canonicalCertaintyScore: 0.9,
                    duplicateConfidenceScore: 0.1,
                    popularityConfidenceScore: 0.7,
                },
            },
            'samsung',
            ['canonicalName', 'slug', 'aliases', 'synonyms']
        );

        expect(quality.canonicalCertainty).toBeGreaterThan(0.9);
        expect(quality.resultConfidence).toBeGreaterThan(0.65);
        expect(quality.reasons).toContain('canonical_match');
    });

    it('suppresses thin or over-deep SEO pages', () => {
        const decision = evaluateSeoCrawlDecision({
            categorySlug: 'mobiles',
            brandSlug: 'apple',
            parentSlug: 'iphone',
            slug: 'iphone-15-blue-128gb-spam-copy',
            canonicalName: 'iphone 15 blue 128gb spam copy',
            displayName: 'iphone 15 blue 128gb spam copy',
            description: '',
            marketplaceTrust: {
                seoQualityScore: 0.45,
                duplicateConfidenceScore: 0.85,
                crawlDepthLimit: 3,
            },
        });

        expect(decision.indexable).toBe(false);
        expect(decision.reasons).toEqual(expect.arrayContaining(['thin_content', 'duplicate_seo_risk', 'crawl_depth_exceeded']));
    });

    it('adds duplicate confidence and moderation intelligence hints without auto-merging', () => {
        const candidates = [
            { _id: 'brand-1', displayName: 'Samsung', canonicalName: 'samsung', slug: 'samsung' },
        ];

        const duplicates = detectDuplicateCandidates('samsung', candidates);
        const hints = buildModerationIntelligenceHints({
            input: 'samsung',
            candidates,
            proposedAliases: ['ssssssssssssamsung whatsapp'],
            proposedSynonyms: ['సామ్సంగ్'],
        });

        expect(duplicates[0].confidence).toBeGreaterThan(0.6);
        expect(hints.map((hint) => hint.type)).toEqual(expect.arrayContaining(['canonical_merge_suggestion', 'suspicious_alias']));
    });

    it('bounds popularity confidence and autocomplete abuse windows', () => {
        const lowConfidence = scorePopularityConfidence({
            usageCount: 1000,
            uniqueUsers: 1,
            windowCount: 1000,
            repeatedQueryCount: 900,
            moderatorTrustScore: 0.2,
        });

        expect(lowConfidence).toBeLessThan(0.4);

        let suppressed = false;
        for (let i = 0; i < 30; i += 1) {
            suppressed = shouldSuppressAutocomplete({
                key: 'test-client',
                search: 'casinooooooo',
                limit: 10,
            });
        }

        expect(suppressed).toBe(true);
    });

    it('records behavioral telemetry and scores search satisfaction safely', () => {
        recordBehavioralSearchTelemetry({
            type: 'search_click',
            query: 'iphone screen',
            sessionKey: 'session-1',
            resultId: 'screen-1',
            resultPosition: 1,
        });
        recordBehavioralSearchTelemetry({
            type: 'duplicate_frustration',
            query: 'iphone screen',
            sessionKey: 'session-1',
            duplicateVisibleCount: 3,
        });

        const satisfaction = scoreSearchSatisfaction({
            impressions: 10,
            clicks: 4,
            autocompleteSelections: 3,
            abandonments: 1,
            refinements: 2,
            zeroResults: 1,
            zeroResultRecoveries: 1,
            duplicateFrustrations: 1,
            transliterationCorrections: 1,
        });
        const snapshot = getCatalogSearchTelemetrySnapshot();

        expect(satisfaction.searchSatisfactionScore).toBeGreaterThan(0.5);
        expect(satisfaction.queryFrustrationScore).toBeLessThan(0.4);
        expect(snapshot.behavioralEvents).toBeGreaterThanOrEqual(2);
        expect(snapshot.searchClicks).toBeGreaterThanOrEqual(1);
    });

    it('classifies marketplace intent without personalization', () => {
        const intent = classifyMarketplaceIntent({
            query: 'iphone screen replacement compatible spare part',
            categorySlug: 'mobiles',
            listingType: 'spare_part',
            pathSegments: ['mobiles', 'apple', 'iphone'],
        });

        expect(intent.intent).toBe('spare_part_compatibility');
        expect(intent.confidence).toBeGreaterThan(0.7);
        expect(intent.signals).toEqual(expect.arrayContaining(['compatibility_terms', 'hierarchy_signal']));
    });

    it('applies trust aging and moderator decay for stale governance signals', () => {
        const now = new Date('2026-05-21T00:00:00.000Z');
        const decision = applyTrustAgingGovernance({
            trustScore: 0.9,
            aliasLastReviewedAt: '2025-01-01T00:00:00.000Z',
            synonymLastReviewedAt: '2025-02-01T00:00:00.000Z',
            transliterationLastReviewedAt: '2025-03-01T00:00:00.000Z',
            moderatorLastActiveAt: '2025-11-01T00:00:00.000Z',
            now,
        });

        expect(decision.reviewRequired).toBe(true);
        expect(decision.adjustedTrustScore).toBeLessThan(0.9);
        expect(decision.reasons).toEqual(expect.arrayContaining(['stale_alias_review', 'inactive_moderator_decay']));
    });

    it('detects behavioral anomalies and recommends bounded suppression', () => {
        const anomaly = detectBehavioralAnomaly({
            query: 'free casinooooo display',
            impressions: 100,
            clicks: 50,
            uniqueUsers: 2,
            autocompleteSelections: 90,
            repeatedQueryCount: 70,
            transliterationCorrections: 40,
        });

        expect(anomaly.anomalyConfidence).toBeGreaterThan(0.6);
        expect(anomaly.suspiciousRankingSuppression).toBe(true);
        expect(anomaly.reasons).toEqual(expect.arrayContaining(['suspicious_query_pattern', 'low_quality_click_concentration']));
    });
});
