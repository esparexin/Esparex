import { LISTING_STATUS } from '@esparex/contracts';
import type { Schema } from 'mongoose';

export function registerAdIndexes(AdSchema: Schema) {
    AdSchema.index({ seoSlug: 1 }, { name: 'idx_ad_seoSlug_unique_idx', unique: true, sparse: true });

    // 🚀 CORE PERFORMANCE INDEXES (Explicitly Named)
    AdSchema.index({ 'location.coordinates': '2dsphere' }, { name: 'idx_ad_geo_coordinates_2dsphere' });

    AdSchema.index(
        { createdAt: -1 },
        {
            name: 'idx_ad_status_live_createdAt_partial_idx',
            partialFilterExpression: { status: LISTING_STATUS.LIVE, isDeleted: false }
        }
    );

    AdSchema.index({ sellerId: 1, status: 1 }, { name: 'idx_ad_sellerId_status_idx' });

    AdSchema.index({ duplicateScore: 1 }, { name: 'idx_ad_duplicateScore_idx' });

    AdSchema.index({ isDuplicateFlag: 1 }, { name: 'idx_ad_isDuplicateFlag_idx' });

    AdSchema.index({ fraudScore: 1 }, { name: 'idx_ad_fraudScore_idx' });

    AdSchema.index({ isSpotlight: 1 }, { name: 'idx_ad_isSpotlight_idx' });

    AdSchema.index({ sellerTrustSnapshot: 1 }, { name: 'idx_ad_sellerTrustSnapshot_idx' });

    AdSchema.index({ sellerPriorityScore: 1 }, { name: 'idx_ad_sellerPriorityScore_idx' });

    AdSchema.index({ expiresAt: 1 }, { name: 'idx_ad_expiresAt_ttl_idx', partialFilterExpression: { isDeleted: true }, expireAfterSeconds: 60 * 60 * 24 * 30 });

    AdSchema.index({ duplicateOf: 1 }, { name: 'idx_ad_duplicateOf_idx' });

    AdSchema.index({ modelId: 1 }, { name: 'idx_ad_modelId_idx' });

    AdSchema.index({ title: 'text', description: 'text' }, { weights: { title: 10, description: 5 }, name: 'idx_ad_text_search_idx' });

    AdSchema.index({ isDeleted: 1 }, { name: 'idx_ad_isDeleted' });

    AdSchema.index({ sparePartId: 1, status: 1, createdAt: -1 }, { name: 'idx_ad_sparePartId_status_idx', sparse: true });

    AdSchema.index({ businessId: 1, status: 1, createdAt: -1 }, { name: 'idx_ad_businessId_status_idx', sparse: true });

    // ─── Phase 1: Unified Listing Engine indexes ──────────────────────────────────
    // Covers: per-listingType feed tabs, admin moderation queue, type-aware cron expiry
    AdSchema.index(
        { listingType: 1, status: 1, createdAt: -1 },
        { name: 'idx_ad_listingType_status_createdAt' }
    );

    // Covers: brand+category search filter used by BrowseAds and related listing discovery
    AdSchema.index(
        { brandId: 1, categoryId: 1, status: 1 },
        { name: 'idx_ad_brand_category_status' }
    );

    // 🚀 ADVANCED INDEX HARDENING 🚀

    // 1. Public visibility listing index — covers status/isDeleted/expiresAt with freshness sort
    // (former narrower ad_status_live_createdAt_minus1_partial index removed — redundant left-prefix of this one)
    AdSchema.index(
        { status: 1, isDeleted: 1, expiresAt: 1, createdAt: -1 },
        {
            name: 'idx_ad_public_visibility_createdAt_idx',
            partialFilterExpression: { isDeleted: false }
        }
    );

    // 2. Spotlight Partial Index
    AdSchema.index(
        { status: 1, isSpotlight: 1, createdAt: -1 },
        {
            name: 'idx_ad_spotlight_live_createdAt_minus1_partial',
            partialFilterExpression: { status: LISTING_STATUS.LIVE }
        }
    );

    AdSchema.index({
        'location.country': 1,
        'location.state': 1,
        'status': 1,
        'createdAt': -1
    }, { name: 'idx_ad_location_hierarchy_visibility_idx' });

    AdSchema.index({
        status: 1,
        categoryId: 1,
        createdAt: -1
    }, { name: 'idx_ad_status_category_freshness_idx' });

    AdSchema.index({
        'location.locationId': 1,
        'categoryId': 1,
        'status': 1,
        'createdAt': -1
    }, { name: 'idx_ad_location_category_freshness_idx' });

    AdSchema.index({ status: 1, locationPath: 1, createdAt: -1 }, { name: 'idx_ad_status_locationPath_freshness_idx' });

    AdSchema.index({ status: 1, expiresAt: 1, categoryId: 1, 'location.coordinates': '2dsphere', freshnessScore: -1 }, { name: 'idx_ad_feed_ranking_freshness_idx' });

    // 🔒 FEED SAFETY: moderationStatus compound index
    // Covers: feed queries filtering by both status + moderationStatus to prevent
    // community-hidden or admin-rejected ads from leaking into public results.
    AdSchema.index(
        { moderationStatus: 1, status: 1, createdAt: -1 },
        { name: 'idx_ad_moderationStatus_status_freshness_idx' }
    );

    // L3 hierarchy support: state-level range scan used by the PR-3 fallback chain
    AdSchema.index(
        { 'location.state': 1, status: 1, createdAt: -1 },
        {
            name: 'idx_ad_state_status_freshness_idx',
            partialFilterExpression: { isDeleted: false }
        }
    );

    // L2 city fallback: used by FeedDecisionEngine city-scope stage
    AdSchema.index(
        { 'location.city': 1, status: 1, createdAt: -1 },
        {
            name: 'idx_ad_city_status_freshness_idx',
            partialFilterExpression: { isDeleted: false }
        }
    );

    // 🚀 SHARDING & CLUSTERING STRATEGY
    AdSchema.index({ sellerId: 1, createdAt: 1 }, { name: 'idx_ad_seller_clustering_idx' });

    // 🚀 OPTIMIZED LISTING SEARCH
    AdSchema.index(
        { categoryId: 1, status: 1, createdAt: -1 },
        {
            name: 'idx_ad_category_listing_search_idx',
            partialFilterExpression: { isDeleted: false }
        }
    );

    AdSchema.index({
        sellerId: 1,
        status: 1,
        categoryId: 1,
        brandId: 1,
        modelId: 1,
        'location.locationId': 1,
        createdAt: -1
    }, { name: 'idx_ad_seller_complex_listing_idx' });

    AdSchema.index(
        { sellerId: 1, status: 1, isSold: 1, deletedAt: 1, createdAt: -1 },
        { name: 'idx_ad_listings_seller_status_isSold_deletedAt_createdAt' }
    );

    AdSchema.index(
        { duplicateFingerprint: 1 },
        {
            name: 'ad_duplicateFingerprint_unique_partial',
            unique: true,
            partialFilterExpression: {
                status: { $in: [LISTING_STATUS.LIVE, LISTING_STATUS.PENDING] },
                duplicateFingerprint: { $exists: true },
                isDeleted: false
            }
        }
    );
}
