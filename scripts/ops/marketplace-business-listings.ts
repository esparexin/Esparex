import { ObjectId } from 'mongodb';
import type { Connection } from 'mongoose';
import type { DailyManifestInput } from './marketplace-types';

interface BusinessListingBatch {
    manifest: DailyManifestInput;
    validCodes: Set<string>;
    bizIdMap: Map<string, { bizId: string; userId: string }>;
    createdIds: Array<{ code: string; type: string; id: string }>;
    ctx: { userConn: Connection };
    createAd: typeof import('../../core/src/domains/listings/application/ad/AdOrchestrator').createAd;
    LISTING_TYPE: typeof import('@esparex/contracts').LISTING_TYPE;
}

export async function createBusinessListings(batch: BusinessListingBatch) {
    const { manifest, validCodes, bizIdMap, createdIds, ctx, createAd, LISTING_TYPE } = batch;
    // 2. Create Services (linked to verified business)
    for (const svc of manifest.services) {
        if (!validCodes.has(svc.code)) continue;
        const bizInfo = bizIdMap.get(svc.businessCode);
        if (!bizInfo) continue;

        const existingService = await ctx.userConn.collection('ads').findOne({
            businessId: new ObjectId(bizInfo.bizId),
            listingType: LISTING_TYPE.SERVICE,
            isDeleted: false
        });
        if (existingService) {
            createdIds.push({ code: svc.code, type: 'service', id: existingService._id.toString() });
            continue;
        }

        const biz = await ctx.userConn.collection('businesses').findOne({ _id: new ObjectId(bizInfo.bizId) });
        if (!biz) continue;

        const createdService = await createAd({
            listingType: LISTING_TYPE.SERVICE,
            title: svc.title,
            description: svc.description,
            price: svc.priceMin,
            priceMin: svc.priceMin,
            priceMax: svc.priceMax,
            diagnosticFee: svc.diagnosticFee,
            categoryId: svc.categoryId,
            serviceTypeIds: [svc.serviceTypeId],
            businessId: bizInfo.bizId,
            sellerType: 'business',
            images: svc.images,
            location: {
                ...(biz.location as Record<string, unknown>),
                locationId: biz.locationId?.toString()
            },
            locationId: biz.locationId?.toString(),
            business: biz
        }, {
            actor: 'USER',
            authUserId: bizInfo.userId,
            sellerId: bizInfo.userId,
        });

        if (createdService) {
            createdIds.push({ code: svc.code, type: 'service', id: String(createdService.id || (createdService as { _id?: string })._id) });
        }
    }

    // 3. Create Spare Parts (linked to verified business)
    for (const part of manifest.spareParts) {
        if (!validCodes.has(part.code)) continue;
        const bizInfo = bizIdMap.get(part.businessCode);
        if (!bizInfo) continue;

        const existingPart = await ctx.userConn.collection('ads').findOne({
            businessId: new ObjectId(bizInfo.bizId),
            listingType: LISTING_TYPE.SPARE_PART,
            isDeleted: false
        });
        if (existingPart) {
            createdIds.push({ code: part.code, type: 'spare_part', id: existingPart._id.toString() });
            continue;
        }

        const biz = await ctx.userConn.collection('businesses').findOne({ _id: new ObjectId(bizInfo.bizId) });
        if (!biz) continue;

        const createdPart = await createAd({
            listingType: LISTING_TYPE.SPARE_PART,
            title: part.title,
            description: part.description,
            price: part.price,
            categoryId: part.categoryId,
            sparePartId: part.sparePartId,
            businessId: bizInfo.bizId,
            sellerType: 'business',
            images: part.images,
            location: {
                ...(biz.location as Record<string, unknown>),
                locationId: biz.locationId?.toString()
            },
            locationId: biz.locationId?.toString(),
            business: biz
        }, {
            actor: 'USER',
            authUserId: bizInfo.userId,
            sellerId: bizInfo.userId,
        });

        if (createdPart) {
            createdIds.push({ code: part.code, type: 'spare_part', id: String(createdPart.id || (createdPart as { _id?: string })._id) });
        }
    }
}
