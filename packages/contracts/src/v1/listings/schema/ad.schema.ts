import { compatibleSuccessSchema, responsePageSchema, responseReference, identifiedResource, responseTimestampSchema } from "../../common/dto/api";
import { LISTING_STATUS_VALUES } from "../enums/listingStatus";
import { z } from "zod";
import { coordinatesSchema } from '../../common/schema/coordinates.schema';
import { LISTING_TYPE_VALUES } from '../enums/listingType';
import { LISTING_DISPLAY_STATUS_VALUES } from "../enums/listingStatus";

export const AdSchema = z.object({
    id: z.string().or(z.number()).transform(String),
    title: z.string(),
    price: z.number(),
    description: z.string(),
    images: z.array(z.string()),
    listingType: z.enum(LISTING_TYPE_VALUES).optional(),
    attributes: z.record(z.string(), z.unknown()).optional(),
    category: z.string().optional(),
    seoSlug: z.string().optional(),
    categoryId: z.string().optional(),
    categoryName: z.string().optional(),
    brandId: z.string().optional(),
    brandName: z.string().optional(),
    modelId: z.string().optional(),
    modelName: z.string().optional(),
    screenSize: z.string().optional(),
    location: z.object({
        city: z.string().optional(),
        state: z.string().optional(),
        country: z.string().optional(),
        display: z.string().optional(),
        address: z.string().optional(),
        locationId: z.string().optional(),
        coordinates: coordinatesSchema.optional(),
    }).passthrough(),
    sellerId: z.string(), // Canonical Ownership Key (SSOT)
    status: z.enum(LISTING_DISPLAY_STATUS_VALUES),
    sellerType: z.enum(['business', 'user']).optional(),
    createdAt: z.string().datetime({ offset: true }),
    updatedAt: z.string().datetime({ offset: true }).optional(),
    views: z.union([
        z.number(),
        z.object({
            total: z.number(),
            unique: z.number(),
            lastViewedAt: z.string().datetime({ offset: true }).optional(),
        })
    ]).optional(),
    deviceCondition: z.enum(['power_on', 'power_off']).optional(),

    brand: z.string().optional(),
    isFeatured: z.boolean().optional(),
    isPremium: z.boolean().optional(),
    isBusiness: z.boolean().optional(),
    verified: z.boolean().optional(),
    inquiries: z.number().optional(),
    likes: z.number().optional(),
    spareParts: z.array(z.union([
        z.string(),
        z.object({
            _id: z.string().optional(),
            id: z.string().optional(),
            name: z.string().optional(),
            slug: z.string().optional(),
            type: z.string().optional()
        }).passthrough()
    ])).optional(),
    sparePartIds: z.array(z.string()).optional(),
    sparePartsSnapshot: z.array(z.object({
        _id: z.string(),
        id: z.string().optional(),
        name: z.string(),
        brand: z.string().optional()
    })).optional(),
    image: z.string().optional(), // Often derived from images[0]
    time: z.string().optional(), // Often derived
    // Extended UI fields
    businessName: z.string().optional(),
    businessId: z.string().optional(),
    businessType: z.string().optional(),
    businessCategory: z.string().optional(),
    businessCity: z.string().optional(),
    businessState: z.string().optional(),
    businessExpiresAt: z.string().optional(),
    sellerName: z.string().optional(), // Normalized display name
    phone: z.string().optional(),
    mobile: z.string().optional(),

    isSpotlight: z.boolean().optional(),
    isBoosted: z.boolean().optional(),
    expiresAt: z.string().datetime({ offset: true }).optional(),
    spotlightExpiresAt: z.string().datetime({ offset: true }).optional(),
    rejectionReason: z.string().optional(),
}).passthrough();

export type Ad = z.infer<typeof AdSchema>;

// Search cards and mutation receipts are projections. Full records can also
// carry populated references and flat coordinate pairs from the Mongo mapper.
const listingWireFields = AdSchema.partial().extend({
    id: z.string().min(1),
    title: AdSchema.shape.title.trim().min(1),
    slug: z.string().optional(),
    moderationStatus: z.string().optional(),
    sellerId: responseReference.optional(),
    categoryId: responseReference.optional(),
    brandId: responseReference.optional(),
    modelId: responseReference.optional(),
    businessId: responseReference.optional(),
    status: z.union([z.enum(LISTING_STATUS_VALUES), z.literal("active")]).optional(),
    location: AdSchema.shape.location.extend({
        coordinates: z.union([coordinatesSchema, coordinatesSchema.shape.coordinates]).optional(),
    }).optional(),
    createdAt: responseTimestampSchema.optional(),
    updatedAt: responseTimestampSchema.optional(),
    expiresAt: responseTimestampSchema.optional(),
    spotlightExpiresAt: responseTimestampSchema.optional(),
    sparePartsSnapshot: z.array(identifiedResource(z.looseObject({
        name: z.string(), brand: z.string().optional(),
    }))).optional(),
});

export const listingProjectionSchema = identifiedResource(listingWireFields);
export type ListingProjection = z.output<typeof listingProjectionSchema>;
export const SAVED_ADS_MAX_LIMIT = 50;
export const SAVED_ADS_MAX_PAGE = 1000;
const savedAdSchema = identifiedResource(listingWireFields.extend({
    _savedAt: responseTimestampSchema.optional(),
}));
export type SavedAdProjection = z.output<typeof savedAdSchema>;
export const savedAdsResponseSchema = compatibleSuccessSchema.extend({
    data: z.array(savedAdSchema),
    pagination: responsePageSchema.required({ total: true, hasMore: true }),
}).refine(({ data, pagination: { page, limit, total, hasMore } }) =>
    page <= SAVED_ADS_MAX_PAGE && limit <= SAVED_ADS_MAX_LIMIT && data.length <= limit &&
    data.length <= Math.max(0, total - (page - 1) * limit) && hasMore === (page * limit < total),
    "Inconsistent saved listings page");
export const savedAdMutationSchema = compatibleSuccessSchema.pick({ success: true, message: true });

export const ownerListingsSchema = z.object({
    items: z.array(listingProjectionSchema),
    pagination: responsePageSchema,
});
export const listingRowsSchema = z.union([
    z.array(listingProjectionSchema),
    ownerListingsSchema.partial({ pagination: true })
        .transform(page => page.items),
]);
export const listingResourceSchema = identifiedResource(listingWireFields.required({
    price: true, images: true, description: true, location: true, sellerId: true, status: true, createdAt: true,
}));

export const listingPageSchema = z.object({
    success: z.literal(true),
    data: z.array(listingProjectionSchema),
    pagination: responsePageSchema,
});

export const listingFeedSchema = z.looseObject({
    ads: z.array(listingProjectionSchema),
    hasMore: z.boolean().optional(),
    isFallback: z.boolean().optional(),
    nextCursor: z.union([z.string(), z.object({
        createdAt: responseTimestampSchema, id: z.string().optional(),
    })]).nullish(),
});
export const listingFeedEnvelope = z.object({ success: z.literal(true), data: listingFeedSchema });
