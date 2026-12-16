import { Schema } from 'mongoose';
import { LISTING_STATUS, LISTING_STATUS_VALUES } from '@esparex/contracts';
import { LISTING_TYPE, LISTING_TYPE_VALUES } from '@esparex/contracts';
import { MODERATION_STATUS, MODERATION_STATUS_VALUES } from '@esparex/contracts';

export const AdSchema: Schema = new Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true },
    isFree: { type: Boolean, default: false },
    currency: { type: String, default: 'INR' },
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true }, // Now Required
    brandId: { type: Schema.Types.ObjectId, ref: 'Brand' },
    modelId: { type: Schema.Types.ObjectId, ref: 'Model' },
    pendingBrandRequestId: { type: Schema.Types.ObjectId, ref: 'CatalogRequest' },
    pendingModelRequestId: { type: Schema.Types.ObjectId, ref: 'CatalogRequest' },
    screenSize: { type: String },
    sparePartIds: {
        type: [{ type: Schema.Types.ObjectId, ref: 'SparePart' }],
        validate: [
            (val: unknown[]) => val.length <= 100,
            '{PATH} exceeds the limit of 100 items'
        ]
    },
    sparePartsSnapshot: [{
        _id: { type: Schema.Types.ObjectId, required: true },
        name: { type: String, required: true },
        brand: { type: String, required: true }
    }],

    images: [{ type: String }],
    thumbnails: [{ type: String }],
    listingType: { type: String, enum: LISTING_TYPE_VALUES, default: LISTING_TYPE.AD },
    attributes: { type: Schema.Types.Mixed },
    sellerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
    sellerType: { type: String, enum: ['user', 'business'], default: 'user' },
    status: {
        type: String,
        enum: LISTING_STATUS_VALUES,
        default: LISTING_STATUS.PENDING
    },
    rejectionReason: { type: String },
    duplicateFingerprint: { type: String },
    duplicateScore: { type: Number, default: 0 },
    duplicateOf: { type: Schema.Types.ObjectId, ref: 'Ad' },
    isDuplicateFlag: { type: Boolean, default: false },
    imageHashes: [{ type: String }],
    isSold: { type: Boolean, default: false },
    soldAt: { type: Date },
    rejectedAt: { type: Date },
    soldReason: {
        type: String,
        enum: ['sold_on_platform', 'sold_outside', 'no_longer_available']
    },
    fraudScore: { type: Number, default: 0 },
    fraudFlags: [{ type: String }],
    moderationStatus: {
        type: String,
        enum: MODERATION_STATUS_VALUES,
        default: MODERATION_STATUS.HELD_FOR_REVIEW
    },
    moderationReason: { type: String },
    seoSlug: { type: String }, // AI Optimized
    location: {
        address: { type: String },
        // ─── DUAL-WRITE CONTRACT (PR 4 — Location SSOT) ───────────────────────
        // `locationId` is the SINGLE SOURCE OF TRUTH reference to the Location
        // collection document. The fields below (`city`, `state`, `country`,
        // `display`) are DERIVED / DENORMALISED copies kept for query performance
        // (text-index fallback for L3 state matching, display purposes).
        //
        // Rules:
        //   1. When `locationId` is set, `city` and `state` MUST be populated
        //      from the referenced Location document at write time.
        //   2. On update, if `locationId` changes, the denormalised fields MUST
        //      be updated atomically in the same operation.
        //   3. Do NOT filter ads by `location.city` or `location.state` alone —
        //      always prefer `location.locationId` where possible.
        // ─────────────────────────────────────────────────────────────────────
        city: { type: String },
        state: { type: String },
        country: { type: String },
        display: { type: String },
        coordinates: {
            type: {
                type: String,
                enum: ['Point'],
                required: true,
                default: 'Point'
            },
            coordinates: {
                type: [Number],
                required: true,
                validate: {
                    validator: function (coords: number[]) {
                        if (!coords || coords.length !== 2) return false;
                        const [lng, lat] = coords;
                        if (lng === 0 && lat === 0) return false;
                        return (
                            lng >= -180 &&
                            lng <= 180 &&
                            lat >= -90 &&
                            lat <= 90
                        );
                    },
                    message: 'Invalid coordinates: must be [longitude, latitude] within valid ranges and non-zero.'
                }
            }
        },
        locationId: { type: Schema.Types.ObjectId, ref: 'Location' }, // Canonical Reference — SSOT
    },
    locationPath: [{ type: Schema.Types.ObjectId, ref: 'Location' }],
    views: {
        total: { type: Number, default: 0 },
        unique: { type: Number, default: 0 },
        favorites: { type: Number, default: 0 },
        chats: { type: Number, default: 0 },
        lastViewedAt: { type: Date }
    },
    deviceCondition: { type: String, enum: ['power_on', 'power_off'] },
    isSpotlight: { type: Boolean, default: false },
    isChatLocked: { type: Boolean, default: false },
    spotlightExpiresAt: { type: Date },
    sellerTrustSnapshot: {
        type: Number,
        default: 50,
        min: 0,
        max: 100
    },
    /**
     * Denormalised snapshot of the seller's active business plan priority weight.
     * Written by BusinessPlanSyncService when a seller's plan changes (approval,
     * upgrade, expiry, renewal). Falls back to the Free plan's priorityWeight
     * when no active business plan exists.
     *
     * Used in adAggregation/pipeline.ts rankScore formula.
     * Range: 1 (Free/default) to 10 (highest Business Pro weight).
     */
    sellerPriorityScore: {
        type: Number,
        default: 1,
        min: 1,
        max: 10
    },
    listingQualityScore: { type: Number, default: 0 },

    expiresAt: { type: Date },
    publishedAt: { type: Date },
    approvedAt: { type: Date },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    expiryWarningSentAt: { type: Date },
    expiryWarningCount: { type: Number, default: 0 },
    spotlightWarningSentAt: { type: Date },
    spotlightWarningCount: { type: Number, default: 0 },
    lastExpiryWarningChannel: { type: String },
    timeline: [{
        status: { type: String, enum: [...LISTING_STATUS_VALUES, 'deleted', 'restored', 'spotlight_expired'], required: true },
        timestamp: { type: Date, required: true },
        reason: { type: String }
    }],
    reviewVersion: { type: Number, default: 0 },
    freshnessScore: { type: Number, default: 0 },

    // --- Unified Listing Engine: Service & Spare Part Extensions ---
    businessId: { type: Schema.Types.ObjectId, ref: 'Business' },
    priceMin: { type: Number },
    priceMax: { type: Number },
    diagnosticFee: { type: Number },
    onsiteService: { type: Boolean, default: false },
    turnaroundTime: { type: String },
    warranty: { type: String },
    included: { type: String },
    excluded: { type: String },
    serviceTypeIds: [{ type: Schema.Types.ObjectId, ref: 'ServiceType' }],
    sparePartId: { type: Schema.Types.ObjectId, ref: 'SparePart' },
    condition: { type: String, enum: ['new', 'used', 'refurbished'] },
    stock: { type: Number },
    deviceType: { type: String }
}, {
    timestamps: true,
    toObject: {
        virtuals: true,
        versionKey: false,
    },
    toJSON: {
        virtuals: true,
        versionKey: false,
        transform: function (_doc, ret) {
            const json = ret as Record<string, unknown> & { _id?: { toString(): string }; id?: string };
            json.id = json._id?.toString();
            delete json._id;
            return json;
        }
    }
});
