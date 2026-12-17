import { registerAdIndexes } from '../adapters/outbound/persistence/AdIndexes';
import { Model, Document, Types, type ClientSession } from 'mongoose';
import softDeletePlugin, { ISoftDeleteDocument } from '../utils/softDeletePlugin';
import { LISTING_STATUS } from '@esparex/contracts';
import { type AdStatusValue } from '@esparex/contracts';
import { LISTING_TYPE, ListingTypeValue } from '@esparex/contracts';
import { type ModerationStatusValue } from '@esparex/contracts';
import { getUserConnection } from '../config/db';
import { GOVERNANCE, MS_IN_DAY } from '../config/constants';
import { chatAvailability } from '../composition/chatAvailability';
import { generateUniqueSlug } from '../utils/slugGenerator';
import { AdSchema } from '../adapters/outbound/persistence/AdFields';

export interface IAd extends Document, ISoftDeleteDocument {
    title: string;
    description: string;
    price: number;
    isFree: boolean;
    currency: string;
    categoryId: Types.ObjectId;
    brandId?: Types.ObjectId;
    modelId?: Types.ObjectId;
    pendingBrandRequestId?: Types.ObjectId;
    pendingModelRequestId?: Types.ObjectId;
    screenSize?: string;
    sparePartIds?: Types.ObjectId[];
    sparePartsSnapshot?: Array<{
        _id: Types.ObjectId;
        name: string;
        brand: string;
    }>;
    images: string[];
    thumbnails?: string[];
    listingType?: ListingTypeValue;
    attributes?: Record<string, unknown>;
    sellerId: Types.ObjectId;
    sellerType: 'user' | 'business';
    status: AdStatusValue;
    rejectionReason?: string;
    duplicateFingerprint?: string;
    duplicateScore: number;
    duplicateOf?: Types.ObjectId;
    isDuplicateFlag: boolean;
    imageHashes: string[];
    isSold?: boolean;
    soldAt?: Date;
    rejectedAt?: Date;
    soldReason?: 'sold_on_platform' | 'sold_outside' | 'no_longer_available';
    fraudScore: number;
    fraudFlags: string[];
    moderationStatus: ModerationStatusValue;
    moderationReason?: string;
    seoSlug: string;
    location: {
        address?: string;
        city?: string;
        state?: string;
        country?: string;
        display?: string;
        coordinates: {
            type: 'Point';
            coordinates: [number, number];
        };
        locationId?: Types.ObjectId;
    };
    locationPath: Types.ObjectId[];
    // ⚠️ DEPRECATED: Views are now tracked in the 'AdMetrics' collection.
    // Fields preserved for backward compatibility during migration.
    views: {
        total: number;
        unique: number;
        favorites: number;
        chats: number;
        lastViewedAt?: Date;
    };
    deviceCondition?: 'power_on' | 'power_off';
    isSpotlight: boolean;
    isChatLocked: boolean;
    spotlightExpiresAt?: Date;
    sellerTrustSnapshot: number;
    sellerPriorityScore: number;
    listingQualityScore: number;

    expiresAt?: Date;
    publishedAt?: Date;
    approvedAt?: Date;
    approvedBy?: Types.ObjectId;
    expiryWarningSentAt?: Date;
    expiryWarningCount: number;
    spotlightWarningSentAt?: Date;
    spotlightWarningCount: number;
    lastExpiryWarningChannel?: string;
    timeline: Array<{
        status: string;
        timestamp: Date;
        reason?: string;
    }>;
    reviewVersion: number;
    freshnessScore: number;

    // --- Unified Listing Engine: Service & Spare Part Extensions ---
    businessId?: Types.ObjectId;
    priceMin?: number;
    priceMax?: number;
    diagnosticFee?: number;
    onsiteService?: boolean;
    turnaroundTime?: string;
    warranty?: string;
    included?: string;
    excluded?: string;
    serviceTypeIds?: Types.ObjectId[];
    sparePartId?: Types.ObjectId;
    condition?: 'new' | 'used' | 'refurbished';
    stock?: number;
    deviceType?: string;
}

registerAdIndexes(AdSchema);
AdSchema.plugin(softDeletePlugin);

const touchesChatAvailability = (update?: Record<string, unknown>): boolean => {
    if (!update) return false;

    const watchedKeys = ['status', 'isDeleted', 'isChatLocked'];
    if (watchedKeys.some((key) => Object.prototype.hasOwnProperty.call(update, key))) {
        return true;
    }

    const nestedUpdateKeys = ['$set', '$unset'] as const;
    return nestedUpdateKeys.some((operator) => {
        const operatorValue = update[operator];
        if (!operatorValue || typeof operatorValue !== 'object') {
            return false;
        }
        return watchedKeys.some((key) =>
            Object.prototype.hasOwnProperty.call(operatorValue, key)
        );
    });
};

AdSchema.pre('save', async function (this: IAd) {
    (this.$locals).syncChatAvailability =
        !this.isNew && (
            this.isModified('status') ||
            this.isModified('isDeleted') ||
            this.isModified('isChatLocked')
        );

    if (!this.seoSlug) {
        // Build an SEO-optimized base for the slug: "Title in City"
        const locationContext = this.location?.city ? ` in ${this.location.city}` : '';
        const slugTitle = `${this.title}${locationContext}`;
        this.seoSlug = await generateUniqueSlug(Ad, slugTitle, undefined);
    }

    // 🛡️ Policy Guard: Enforce listing expiry invariant on live listings
    if (this.status === LISTING_STATUS.LIVE && !this.isDeleted) {
        const now = Date.now();
        const maxCeilingDays = this.listingType === LISTING_TYPE.SERVICE
            ? 365
            : this.listingType === LISTING_TYPE.SPARE_PART
                ? 180
                : 90;
        const maxAllowedExpiryMs = now + (maxCeilingDays * MS_IN_DAY);

        if (this.isNew || !this.expiresAt) {
            const defaultDays = this.listingType === LISTING_TYPE.SERVICE
                ? 90
                : this.listingType === LISTING_TYPE.SPARE_PART
                    ? 60
                    : GOVERNANCE.AD.EXPIRY_DAYS;
            this.expiresAt = new Date(now + (defaultDays * MS_IN_DAY));
        } else if (this.expiresAt.getTime() <= now) {
            this.status = LISTING_STATUS.EXPIRED as AdStatusValue;
        } else if (this.expiresAt.getTime() > maxAllowedExpiryMs + MS_IN_DAY) {
            this.expiresAt = new Date(maxAllowedExpiryMs);
        }
    }
});

AdSchema.pre('findOneAndUpdate', function () {
    const update = this.getUpdate() as Record<string, unknown> | undefined;
    (this as { _syncChatAvailability?: boolean })._syncChatAvailability = touchesChatAvailability(update);
    if (!update) return;
});

AdSchema.post('save', async function (doc: IAd) {
    const shouldSync = Boolean((doc.$locals).syncChatAvailability);
    if (!shouldSync) return;

    const session = typeof doc.$session === 'function' ? doc.$session() : undefined;
    await chatAvailability.syncConversationAvailabilityForListing(
        {
            _id: doc._id,
            status: doc.status,
            isDeleted: doc.isDeleted,
            isChatLocked: doc.isChatLocked,
        },
        session
    );
});

AdSchema.post('findOneAndUpdate', async function (doc: IAd | null) {
    if (!(this as { _syncChatAvailability?: boolean })._syncChatAvailability || !doc) {
        return;
    }

    const options = this.getOptions() as { session?: unknown };
    await chatAvailability.syncConversationAvailabilityForListing(
        {
            _id: doc._id,
            status: doc.status,
            isDeleted: doc.isDeleted,
            isChatLocked: doc.isChatLocked,
        },
        (options.session as ClientSession | undefined) || undefined
    );
});

// POST-SAVE ERROR HOOK implementation removed (duplicate mutation of seoSlug)
const Ad: Model<IAd> = (getUserConnection().models.Ad as Model<IAd> | undefined) || getUserConnection().model<IAd>('Ad', AdSchema);

export default Ad;
