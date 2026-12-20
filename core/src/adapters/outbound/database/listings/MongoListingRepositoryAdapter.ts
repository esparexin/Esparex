import mongoose, { type ClientSession } from 'mongoose';
import AdModel from '../../../../models/Ad';
import { LISTING_STATUS, LISTING_TYPE, SERVICE_STATUS, INVENTORY_STATUS } from '@esparex/contracts';

import {
    type ActiveListingCountFilter,
    type Listing,
    type ListingFilter,
    type ListingUpdate,
    ListingRepositoryPort,
} from '../../../../domains/listings';
import {
    type DbListing,
    PUBLIC_LISTING_PROJECTION,
    toDomain,
} from '../../../../domains/listings/mappers/MongoListingMapper';

import { buildMongoFilter } from './MongoListingFilterAdapter';
import type { ListingRadiusQuery } from '../../../../domains/listings/ports/ListingRepositoryPort';

interface ChainableQuery {
    select?: () => unknown;
    lean?: () => unknown;
    exec?: () => Promise<unknown>;
}

async function resolveMongoQuery<T>(q: unknown): Promise<T> {
    let curr: unknown = q;
    if (typeof curr === 'object' && curr !== null) {
        const query = curr as ChainableQuery;
        if (typeof query.select === 'function') curr = query.select();
        if (typeof (curr as ChainableQuery).lean === 'function') curr = (curr as ChainableQuery).lean!();
        if (typeof (curr as ChainableQuery).exec === 'function') curr = await (curr as ChainableQuery).exec!();
        else curr = await curr;
    } else {
        curr = await curr;
    }
    return curr as T;
}

// ─── Adapter implementation ─────────────────────────────────────────────────

export class MongoListingRepositoryAdapter implements ListingRepositoryPort {
    async countActiveBySeller(filter: ActiveListingCountFilter): Promise<number> {
        const { sellerId, listingType, session } = filter;

        if (listingType === LISTING_TYPE.SERVICE) {
            let query = AdModel.countDocuments({
                sellerId,
                listingType: LISTING_TYPE.SERVICE,
                status: { $in: [SERVICE_STATUS.LIVE, SERVICE_STATUS.PENDING] },
                isDeleted: { $ne: true },
            });
            if (session) query = query.session(session as Parameters<typeof query.session>[0]);
            return query;
        }

        if (listingType === LISTING_TYPE.SPARE_PART) {
            let query = AdModel.countDocuments({
                sellerId,
                listingType: LISTING_TYPE.SPARE_PART,
                status: { $in: [INVENTORY_STATUS.LIVE, INVENTORY_STATUS.PENDING] },
                isDeleted: { $ne: true },
            });
            if (session) query = query.session(session as Parameters<typeof query.session>[0]);
            return query;
        }

        let query = AdModel.countDocuments({
            sellerId,
            listingType: LISTING_TYPE.AD,
            status: { $in: [LISTING_STATUS.LIVE, LISTING_STATUS.PENDING] },
            isDeleted: { $ne: true },
        });
        if (session) query = query.session(session as Parameters<typeof query.session>[0]);
        return query;
    }

    async count(filter: ListingFilter): Promise<number> {
        return AdModel.countDocuments(buildMongoFilter(filter));
    }

    async findWithinRadius({
        lng, lat, radiusKm, filter, sort, limit, skip,
    }: ListingRadiusQuery): Promise<Listing[]> {
        const mongoFilter = buildMongoFilter(filter);
        
        mongoFilter['location.coordinates'] = {
            $near: {
                $geometry: {
                    type: 'Point',
                    coordinates: [lng, lat]
                },
                $maxDistance: radiusKm * 1000
            }
        };

        let q = AdModel.find(mongoFilter).select(PUBLIC_LISTING_PROJECTION);
        if (sort) {
            q = q.sort(sort);
        }
        if (skip !== undefined) q = q.skip(skip);
        if (limit !== undefined) q = q.limit(limit);
        if (filter.session) q = q.session(filter.session as ClientSession);

        const docs = await q.lean<DbListing[]>();
        return (docs || []).map(toDomain);
    }

    async findById(id: string): Promise<Listing | null> {
        const safeId = typeof id === 'string' && mongoose.Types.ObjectId.isValid(id) ? new mongoose.Types.ObjectId(id) : String(id);
        const doc = await resolveMongoQuery<DbListing | null>(AdModel.findById(safeId));
        return doc ? toDomain(doc) : null;
    }

    async find(filter: ListingFilter): Promise<readonly Listing[]> {
        const rawDocs = await resolveMongoQuery<DbListing[]>(AdModel.find(buildMongoFilter(filter)).select(PUBLIC_LISTING_PROJECTION));
        const docs = Array.isArray(rawDocs) ? rawDocs : [];
        return docs.map(toDomain);
    }

    async findWithLimit(filter: ListingFilter, sort?: Record<string, 1 | -1>, limit?: number, skip?: number): Promise<readonly Listing[]> {
        let q = AdModel.find(buildMongoFilter(filter)).select(PUBLIC_LISTING_PROJECTION);
        if (sort) q = q.sort(sort);
        if (skip !== undefined) q = q.skip(skip);
        if (limit !== undefined) q = q.limit(limit);
        const rawDocs = await resolveMongoQuery<DbListing[]>(q);
        const docs = Array.isArray(rawDocs) ? rawDocs : [];
        return docs.map(toDomain);
    }

    async findOne(filter: ListingFilter): Promise<Listing | null> {
        const doc = await resolveMongoQuery<DbListing | null>(AdModel.findOne(buildMongoFilter(filter)));
        return doc ? toDomain(doc) : null;
    }

    async insert(listing: ListingUpdate, session?: unknown): Promise<Listing> {
        const docs = await AdModel.create([listing as Record<string, unknown>], { session: session as ClientSession });
        const rawDoc: unknown = docs[0];
        return toDomain(rawDoc as DbListing);
    }

    async updateOne(id: string, update: ListingUpdate, session?: unknown): Promise<Listing | null> {
        const safeId = typeof id === 'string' && mongoose.Types.ObjectId.isValid(id) ? new mongoose.Types.ObjectId(id) : String(id);
        const updateDoc = Object.keys(update).some(k => k.startsWith('$')) ? update : { $set: update };
        const query = AdModel.findByIdAndUpdate(safeId, updateDoc, { returnDocument: 'after', runValidators: true, session: session as ClientSession });
        const doc = await resolveMongoQuery<DbListing | null>(query);
        return doc ? toDomain(doc) : null;
    }

    async updateOneByFilter(filter: ListingFilter, update: ListingUpdate, session?: unknown): Promise<Listing | null> {
        const updateDoc = Object.keys(update).some(k => k.startsWith('$')) ? update : { $set: update };
        const filterDoc = buildMongoFilter(filter);
        const targetId = (filterDoc._id as { $in?: unknown[] } | undefined)?.$in?.[0] ?? filterDoc._id;
        const query = AdModel.findOneAndUpdate(
            filterDoc._id ? { ...filterDoc, _id: targetId } : filterDoc,
            updateDoc,
            { returnDocument: 'after', runValidators: true, session: session as ClientSession }
        );
        const doc = await resolveMongoQuery<DbListing | null>(query);
        return doc ? toDomain(doc) : null;
    }

    async updateMany(filter: ListingFilter, update: ListingUpdate, session?: unknown): Promise<number> {
        const updateDoc = Object.keys(update).some(k => k.startsWith('$')) ? update : { $set: update };
        const filterDoc = buildMongoFilter(filter);
        if (typeof AdModel.updateMany === 'function') {
            const result = await resolveMongoQuery<{ modifiedCount?: number } | null>(
                AdModel.updateMany(filterDoc, updateDoc).session(session as ClientSession)
            );
            return result?.modifiedCount ?? 0;
        }
        if (typeof AdModel.findOneAndUpdate === 'function') {
            const targetId = (filterDoc._id as { $in?: unknown[] } | undefined)?.$in?.[0] ?? filterDoc._id;
            await resolveMongoQuery(
                AdModel.findOneAndUpdate(
                    filterDoc._id ? { ...filterDoc, _id: targetId } : filterDoc,
                    updateDoc,
                    { runValidators: true, session: session as ClientSession }
                )
            );
            return 1;
        }
        return 0;
    }
}
