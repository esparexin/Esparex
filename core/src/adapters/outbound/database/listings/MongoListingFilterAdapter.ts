import mongoose from 'mongoose';
import type { ListingFilter } from '../../../../domains/listings';

function toMongoId(id: unknown): unknown {
    if (typeof id === 'string' && mongoose.Types.ObjectId.isValid(id)) {
        return new mongoose.Types.ObjectId(id);
    }
    if (typeof id === 'string' || typeof id === 'number') {
        return id;
    }
    return String(id ?? '');
}

export function buildMongoFilter(filter: ListingFilter): Record<string, unknown> {
    const mongoFilter: Record<string, unknown> = {};

    if (filter._id !== undefined) {
        mongoFilter._id = typeof filter._id === 'object' && filter._id !== null ? filter._id : toMongoId(filter._id);
    }
    if (filter.minPrice !== undefined || filter.maxPrice !== undefined) {
        const priceClause: Record<string, number> = {};
        if (filter.minPrice !== undefined) priceClause.$gte = filter.minPrice;
        if (filter.maxPrice !== undefined) priceClause.$lte = filter.maxPrice;
        mongoFilter.price = priceClause;
    } else if (filter.price !== undefined) {
        mongoFilter.price = filter.price;
    }
    if (filter.titleQuery) {
        mongoFilter.title = { $regex: new RegExp(filter.titleQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') };
    }
    if (filter.imageHashes !== undefined) {
        mongoFilter.imageHashes = filter.imageHashes;
    }
    if (filter.allowedStatuses && filter.allowedStatuses.length > 0) {
        mongoFilter.status = { $in: filter.allowedStatuses };
    } else if (filter.status) {
        mongoFilter.status = Array.isArray(filter.status) ? { $in: filter.status } : filter.status;
    }
    if (filter.seoSlug !== undefined) mongoFilter.seoSlug = filter.seoSlug;
    if (filter.listingType) mongoFilter.listingType = filter.listingType;
    if (filter.excludeSellerId) {
        mongoFilter.sellerId = { ...(mongoFilter.sellerId as Record<string, unknown> || {}), $ne: toMongoId(filter.excludeSellerId) };
    } else if (filter.sellerId) {
        mongoFilter.sellerId = typeof filter.sellerId === 'object' ? filter.sellerId : toMongoId(filter.sellerId);
    }
    if (filter.categoryId) mongoFilter.categoryId = typeof filter.categoryId === 'object' ? filter.categoryId : toMongoId(filter.categoryId);
    if (filter.brandId) mongoFilter.brandId = typeof filter.brandId === 'object' ? filter.brandId : toMongoId(filter.brandId);
    if (filter.modelId) mongoFilter.modelId = typeof filter.modelId === 'object' ? filter.modelId : toMongoId(filter.modelId);
    if (filter.duplicateFingerprint) {
        mongoFilter.duplicateFingerprint = filter.duplicateFingerprint;
    }
    if (filter.isDeleted !== undefined) {
        if (typeof filter.isDeleted === 'object' && filter.isDeleted !== null) {
            mongoFilter.isDeleted = filter.isDeleted;
        } else {
            mongoFilter.isDeleted = filter.isDeleted;
        }
    }
    if (filter.isSold !== undefined) mongoFilter.isSold = filter.isSold;
    if (filter.ids && filter.ids.length > 0) {
        mongoFilter._id = { $in: filter.ids.map(id => toMongoId(id)) };
    }
    if (filter.idsNotIn && filter.idsNotIn.length > 0) {
        mongoFilter._id = { ...(mongoFilter._id as Record<string, unknown> || {}), $nin: filter.idsNotIn.map(id => toMongoId(id)) };
    }
    if (filter.excludeStatus && filter.excludeStatus.length > 0) {
        mongoFilter.status = { ...(mongoFilter.status as Record<string, unknown> || {}), $nin: filter.excludeStatus };
    }
    const locationIdValue = filter.locationId || (filter['location.locationId'] as string);
    if (locationIdValue) {
        mongoFilter['location.locationId'] = toMongoId(locationIdValue);
    }
    if (filter.locationCity) {
        mongoFilter['location.city'] = filter.locationCity;
    }
    if (filter.locationState) {
        mongoFilter['location.state'] = filter.locationState;
    }
    if (filter.locationPath) {
        mongoFilter.locationPath = toMongoId(filter.locationPath);
    }
    if (filter.spotlightActiveOnly) {
        mongoFilter.isSpotlight = true;
        mongoFilter.spotlightExpiresAt = { $gt: new Date() };
    } else if (filter.isSpotlight !== undefined) {
        mongoFilter.isSpotlight = filter.isSpotlight;
    }
    if (filter.spotlightExpiredBefore) {
        mongoFilter.spotlightExpiresAt = { $lte: filter.spotlightExpiredBefore };
    } else if (filter.spotlightExpiresAt) {
        mongoFilter.spotlightExpiresAt = filter.spotlightExpiresAt;
    }
    if (filter.expiredBefore) {
        mongoFilter.expiresAt = { $lte: filter.expiredBefore };
    } else if (filter.expiresAt) {
        mongoFilter.expiresAt = filter.expiresAt;
    }
    if (filter.sparePartIds) {
        mongoFilter.sparePartIds = toMongoId(filter.sparePartIds);
    }
    if (filter.favoritesGreaterThan !== undefined) {
        mongoFilter['views.favorites'] = { $gt: filter.favoritesGreaterThan };
    }
    if (filter.allowedModerationStatuses && filter.allowedModerationStatuses.length > 0) {
        mongoFilter.moderationStatus = { ...(mongoFilter.moderationStatus as Record<string, unknown> || {}), $in: filter.allowedModerationStatuses };
    } else if (filter.excludeModerationStatuses && filter.excludeModerationStatuses.length > 0) {
        mongoFilter.moderationStatus = { ...(mongoFilter.moderationStatus as Record<string, unknown> || {}), $nin: filter.excludeModerationStatuses };
    } else if (filter.moderationStatus) {
        mongoFilter.moderationStatus = filter.moderationStatus;
    }

    // Cursor pagination mapping
    if (filter.cursorCreatedAt) {
        if (filter.cursorId) {
            mongoFilter.$or = [
                ...(mongoFilter.$or as Record<string, unknown>[] || []),
                { createdAt: { $lt: filter.cursorCreatedAt } },
                {
                    createdAt: filter.cursorCreatedAt,
                    _id: { $lt: toMongoId(filter.cursorId) }
                }
            ];
        } else {
            mongoFilter.createdAt = { $lt: filter.cursorCreatedAt };
        }
    }

    if (filter.$or && !filter.cursorCreatedAt) {
        mongoFilter.$or = filter.$or;
    } else if (filter.$or && filter.cursorCreatedAt) {
        // If we already set $or from cursor, merge any existing $or using $and
        const existingOr = mongoFilter.$or as Record<string, unknown>[];
        delete mongoFilter.$or;
        mongoFilter.$and = [
            { $or: filter.$or },
            { $or: existingOr }
        ];
    }

    return mongoFilter;
}
