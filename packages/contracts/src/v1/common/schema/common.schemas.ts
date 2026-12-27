import { z } from 'zod';
import { coordinatesSchema } from './coordinates.schema';
export { coordinatesSchema } from './coordinates.schema';

import { CONTACT_LIMITS, PRICE_LIMITS } from '../constants/fieldLimits';
export {
    CONTACT_LIMITS,
} from '../constants/fieldLimits';

// Re-export centralized text validation schemas
export {
    validatedTextSchema,
    titleSchema,
    titleExtendedSchema,
    descriptionSchema,
    descriptionExtendedSchema,
    shortTextSchema,
    nameSchema,
    businessNameSchema,
    searchQuerySchema,
    addressSchema,
    optionalTextSchema,
    type ValidatedTitle,
    type ValidatedTitleExtended,
    type ValidatedDescription,
    type ValidatedDescriptionExtended,
    type ValidatedShortText,
    type ValidatedName,
    type ValidatedBusinessName
} from './text.schema';

// NOTE: textValidator and bannedWords are business logic — they remain in @esparex/shared only.

/**
 * Common validation schemas for code reuse
 * Reduces duplication across validators
 */

// Opt-in representation of the health resource. Default monitoring clients keep diagnostics.
export const AVAILABILITY_MEDIA_TYPE = 'application/vnd.esparex.availability+json';
export const availabilitySchema = z.discriminatedUnion('success', [
    // Older deployments send status instead of readiness. Reject contradictory states.
    z.object({ success: z.literal(true), readiness: z.literal('ready').optional(), status: z.literal('ok').optional() }),
    z.object({ success: z.literal(false), readiness: z.enum(['degraded', 'unavailable']).optional() }),
]);

export const trimString = (value: unknown): unknown => {
    if (typeof value !== 'string') return value;
    return value.trim();
};

export const optionalTrimmedString = <T extends z.ZodTypeAny>(schema: T) =>
    z.preprocess((value) => {
        if (typeof value !== 'string') return value;
        const trimmed = value.trim();
        return trimmed === '' ? undefined : trimmed;
    }, schema.optional());

export const optionalTrimmedStringSchema = optionalTrimmedString(z.string());

// ObjectId validation
export const objectIdSchema = z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid ObjectId');

// Phone number validation
export const phoneSchema = z.string()
    .min(10, 'Phone number must be at least 10 digits')
    .max(20, 'Phone number must be less than 20 characters')
    .transform((val) => val.replace(/\s+/g, '')) // Remove whitespace
    .refine(
        (val) => val.replace(/\D/g, '').length >= 10,
        'Phone number must contain at least 10 digits'
    );

// Email validation (Strict canonical SSOT)
export const emailSchema = z.string()
    .trim()
    .min(1, 'Email is required')
    .email(CONTACT_LIMITS.EMAIL.ERROR_FORMAT)
    .max(CONTACT_LIMITS.EMAIL.MAX, CONTACT_LIMITS.EMAIL.ERROR_MAX)
    .toLowerCase();

// Optional email schema accepting empty string literal per Form & Zod Governance
export const optionalEmailSchema = z.union([emailSchema, z.literal('')]).optional();

// URL validation (optional)
export const urlSchema = z.string()
    .url('Invalid URL format')
    .max(2048, 'URL must be less than 2048 characters')
    .optional();

// Image URL array validation
export const imageArraySchema = (min: number = 1, max: number = 10) =>
    z.array(z.string().url('Invalid image URL'))
        .min(min, `At least ${min} image(s) required`)
        .max(max, `Maximum ${max} images allowed`);

// Price validation (limits owned by PRICE_LIMITS in fieldLimits.ts)
export const priceSchema = z.number()
    .min(PRICE_LIMITS.MIN, PRICE_LIMITS.ERROR_MIN)
    .max(PRICE_LIMITS.MAX, PRICE_LIMITS.ERROR_MAX);

// Price range validation (with refinement)
export const priceRangeSchema = z.object({
    minPrice: priceSchema.optional(),
    maxPrice: priceSchema.optional()
}).refine((data) => {
    if (data.minPrice !== undefined && data.maxPrice !== undefined) {
        return data.maxPrice >= data.minPrice;
    }
    return true;
}, {
    message: 'Maximum price must be greater than or equal to minimum price',
    path: ['maxPrice']
});

// Date range validation
export const dateRangeSchema = z.object({
    startDate: z.date().optional(),
    endDate: z.date().optional()
}).refine((data) => {
    if (data.startDate && data.endDate) {
        return data.endDate >= data.startDate;
    }
    return true;
}, {
    message: 'End date must be after start date',
    path: ['endDate']
});

// Pagination schemas
export const paginationQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20)
});

// Sort schema
export const sortQuerySchema = z.object({
    sortBy: z.string().optional(),
    sortOrder: z.enum(['asc', 'desc', '1', '-1']).optional().default('desc')
});

// Location schema (nested object)
export const locationSchema = z.object({
    address: z.string().optional(),
    city: z.string().min(1, 'City is required'),
    state: z.string().min(1, 'State is required'),
    country: z.string().min(1, 'Country is required').default('Unknown'),
    pincode: optionalTrimmedString(z.string().min(4).max(10)),
    coordinates: coordinatesSchema.optional(),
    locationId: objectIdSchema.optional()
});

// Status enum (common across entities)
export const statusSchema = z.enum([
    'active',
    'inactive',
    'pending',
    'approved',
    'rejected',
    'expired',
    'sold'
]);

// Type exports for reuse
export type ObjectId = z.infer<typeof objectIdSchema>;
export type Coordinates = z.infer<typeof coordinatesSchema>;
export type Phone = z.infer<typeof phoneSchema>;
export type Email = z.infer<typeof emailSchema>;
export type PriceRange = z.infer<typeof priceRangeSchema>;
export type LocationPayload = z.infer<typeof locationSchema>;
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
export type SortQuery = z.infer<typeof sortQuerySchema>;
export type Status = z.infer<typeof statusSchema>;
