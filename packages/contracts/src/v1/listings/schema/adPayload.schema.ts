import { z } from 'zod';
import { MAX_AD_IMAGES, MAX_AD_SPARE_PARTS, MIN_AD_TITLE_CHARS, MAX_AD_TITLE_CHARS, MIN_AD_DESCRIPTION_CHARS, MAX_AD_DESCRIPTION_CHARS } from '../../common/constants/adLimits';
import { PRICE_LIMITS, TEXT_LIMITS } from '../../common/constants/fieldLimits';
import { objectIdSchema } from '../../common/schema/common.schemas';
import { LocationMetaSchema } from '../../common/schema/location.schema';
import { validatedTextSchema } from '../../common/schema/text.schema';
import { LISTING_TYPE, LISTING_TYPE_VALUES } from '../enums/listingType';



// Single ObjectId owner: common.schemas objectIdSchema (audit E2).
// optionalObjectId keeps the z.literal('') union per Form & Zod governance.
const optionalObjectId = z.union([objectIdSchema, z.literal('')]).optional();




/* ────────────────────────────────────────────── */
/* BASE SCHEMA (NO refine / NO transform)        */
/* ────────────────────────────────────────────── */
export const BaseAdPayloadSchema = z.object({
    categoryId: optionalObjectId, // Canonical
    sparePartId: optionalObjectId, // Canonical — matches Ad.sparePartId model field
    serviceTypeIds: z.array(optionalObjectId).optional(), // Unified support for service types
    brandId: optionalObjectId, // Canonical
    modelId: optionalObjectId, // Canonical
    pendingBrandRequestId: optionalObjectId,
    pendingModelRequestId: optionalObjectId,
    customBrandName: z.union([z.string().trim().max(TEXT_LIMITS.BUSINESS_NAME.MAX), z.literal('')]).optional(),
    customModelName: z.union([z.string().trim().max(TEXT_LIMITS.BUSINESS_NAME.MAX), z.literal('')]).optional(),

    screenSize: z.string(),
    listingType: z.enum(LISTING_TYPE_VALUES).optional(),
    attributes: z.record(z.string(), z.unknown()).optional(),

    // Uses centralized text validation (bans profanity, gibberish, etc.)
    title: validatedTextSchema({
        fieldName: 'Title',
        minLength: MIN_AD_TITLE_CHARS,
        maxLength: MAX_AD_TITLE_CHARS,
        }),

    // Uses centralized text validation (bans profanity, gibberish, etc.)
    description: validatedTextSchema({
        fieldName: 'Description',
        minLength: MIN_AD_DESCRIPTION_CHARS,
        maxLength: MAX_AD_DESCRIPTION_CHARS,
        }),

    price: z.preprocess(
        (val) => {
            if (typeof val !== 'string') return val;
            const trimmed = val.trim();
            if (trimmed === '') return undefined;
            const n = parseFloat(trimmed);
            return isNaN(n) ? undefined : n;
        },
        z.number({
            error: issue => issue.input === undefined ? 'Price is required' : 'Enter a valid price',
        }).min(PRICE_LIMITS.MIN, PRICE_LIMITS.ERROR_MIN).max(PRICE_LIMITS.MAX, PRICE_LIMITS.ERROR_MAX)
    ),
    images: z
        .array(z.string(), {
            error: 'Please add at least one photo to continue.',
        })
        .min(1, 'Please add at least one photo to continue.')
        .max(MAX_AD_IMAGES, `Maximum ${MAX_AD_IMAGES} images allowed`),

    // Retired. Canonical location id must be nested under location.locationId.
    locationId: z.never().optional(),
    location: LocationMetaSchema,


    spareParts: z
        .array(objectIdSchema)
        .max(10, `Maximum ${MAX_AD_SPARE_PARTS} spare parts allowed`)
        .optional(),
    deviceCondition: z.enum(['power_on', 'power_off']).optional(),
    isFree: z.boolean().default(false),
});

/* ────────────────────────────────────────────── */
/* FULL CREATE SCHEMA (USED FOR POST AD)         */
/* ────────────────────────────────────────────── */
const ListingFields = BaseAdPayloadSchema.extend({ screenSize: BaseAdPayloadSchema.shape.screenSize.optional() });
export function hasListingLocation(location: z.output<typeof LocationMetaSchema> | null | undefined) {
    return Boolean(location?.locationId && location.city?.trim() && location.state?.trim() && location.coordinates);
}

const validateListing = (data: z.output<typeof ListingFields>, ctx: z.RefinementCtx) => {
    if (!hasListingLocation(data.location)) {
        ctx.addIssue({
            path: ['location'],
            message: 'Please select a location from the dropdown menu.',
            code: z.ZodIssueCode.custom,
        });
    }

    if (!data.categoryId) {
        ctx.addIssue({
            path: ['categoryId'],
            message: 'Category is required',
            code: z.ZodIssueCode.custom,
        });
    }

    // Models are optional, but an existing model always needs its catalog parent.
    if ((data.modelId && !data.brandId) || (data.customModelName && !data.brandId && !data.customBrandName)) {
        ctx.addIssue({ path: ['brandId'], message: 'Select a brand for this model', code: z.ZodIssueCode.custom });
    }

    // Free item vs priced item rule: if not marked free, price must be at least ₹1
    if (!data.isFree && (data.price === undefined || data.price < 1)) {
        ctx.addIssue({
            path: ['price'],
            message: 'Price must be at least ₹1',
            code: z.ZodIssueCode.custom,
        });
    }

    // Reject duplicate images within the same ad
    if (Array.isArray(data.images) && data.images.length > 0) {
        const uniqueImages = new Set(data.images);
        if (uniqueImages.size !== data.images.length) {
            ctx.addIssue({
                path: ['images'],
                message: 'Duplicate photos detected. Please remove duplicate images.',
                code: z.ZodIssueCode.custom,
            });
        }
    }

    // 🔐 GOVERNANCE RULE 4: MODEL/SIZE SELECTION (RELAXED)
    // Model selection is now optional per upcoming UX requirements.
    // If brandId is present, modelId remains optional.


    // 🔐 GOVERNANCE RULE 7: SPARE PARTS (Decoupled from Power Status)
    // Spare parts are now informational metadata and no longer conditionally required based on power status.
};

export const AdPayloadSchema = BaseAdPayloadSchema.superRefine(validateListing);
export const ListingCreatePayloadSchema = ListingFields.superRefine((data, ctx) => {
    if ((data.listingType ?? LISTING_TYPE.AD) === LISTING_TYPE.AD && data.screenSize === undefined) {
        ctx.addIssue({ code: 'custom', path: ['screenSize'], message: 'Screen size field is required for ads.' });
    }
    validateListing(data, ctx);
});

/* ────────────────────────────────────────────── */
/* PARTIAL UPDATE SCHEMA (USED FOR PATCH / EDIT) */
/* ────────────────────────────────────────────── */
export const PartialAdPayloadSchema = BaseAdPayloadSchema.extend({ isFree: BaseAdPayloadSchema.shape.isFree.removeDefault() }).partial();

/* ────────────────────────────────────────────── */
/* TYPES                                         */
/* ────────────────────────────────────────────── */
export type BaseAdPayload = z.infer<typeof BaseAdPayloadSchema>;
export type AdPayload = z.infer<typeof AdPayloadSchema>;
export type PartialAdPayload = z.infer<typeof PartialAdPayloadSchema>;
