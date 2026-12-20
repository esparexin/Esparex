import { z } from 'zod';
import { objectIdSchema, paginationQuerySchema } from '../../common/schema/common.schemas';
import { paginatedEnvelopeSchema, successEnvelopeSchema } from '../../common/dto/api';

export const catalogRequestTypeSchema = z.enum(['brand', 'model']);
export const storedCatalogRequestStatusSchema = z.enum(['pending', 'approved', 'rejected', 'merged', 'resolved']);
export const catalogRequestStatusSchema = z.enum([...storedCatalogRequestStatusSchema.options, 'duplicate']);

export type CatalogRequestType = z.infer<typeof catalogRequestTypeSchema>;
export type CatalogRequestStatus = z.infer<typeof catalogRequestStatusSchema>;

const reason = z.string().trim().min(1).max(500);
export const catalogRequestListQuerySchema = paginationQuerySchema.extend({
    status: z.enum(['all', ...catalogRequestStatusSchema.options]).default('all'),
    requestType: catalogRequestTypeSchema.optional(),
    q: z.preprocess(value => typeof value === 'string' ? value.trim() || undefined : value,
        z.union([z.string().max(120), z.literal('')]).optional()),
}).loose();
export const adminCatalogRequestStatsQuerySchema = catalogRequestListQuerySchema.pick({ requestType: true });
export const approveCatalogRequestSchema = z.strictObject({
    adminNotes: z.union([z.string().trim().max(1200), z.literal('')]).optional(),
});
export const rejectCatalogRequestSchema = approveCatalogRequestSchema.extend({ rejectionReason: reason });
export const markCatalogRequestDuplicateSchema = approveCatalogRequestSchema.extend({ duplicateOfEntityId: objectIdSchema });
export const bulkCatalogRequestIdsSchema = z.object({
    requestIds: z.array(objectIdSchema).min(1, 'At least one request ID is required'),
});
export const bulkRejectCatalogRequestSchema = bulkCatalogRequestIdsSchema.extend({ reason });
export const bulkMarkCatalogRequestDuplicateSchema = bulkCatalogRequestIdsSchema.extend({ duplicateOfId: objectIdSchema });
export type CatalogRequestListFilters = Partial<Pick<z.output<typeof catalogRequestListQuerySchema>,
    'status' | 'requestType' | 'q' | 'page' | 'limit'>>;

const timestamp = z.union([z.iso.datetime({ offset: true }), z.date().transform(date => date.toISOString())]);
const reference = z.object({ id: z.string(), _id: z.string().optional() });
const entity = reference.extend({ name: z.string().optional(), slug: z.string().optional() });
const requester = reference.extend({
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    email: z.string().optional(),
    mobile: z.string().optional(),
});
const count = z.number().int().nonnegative();

const item = z.looseObject({
    id: z.string(),
    requestType: catalogRequestTypeSchema,
    categoryId: z.union([z.string(), entity]),
    parentBrandId: z.union([z.string(), entity]).optional(),
    listingId: z.string().optional(),
    requestedName: z.string(),
    canonicalName: z.string(),
    normalizedName: z.string().optional(),
    slug: z.string(),
    requestedBy: z.union([z.string(), requester]),
    requestCount: count.optional(),
    status: catalogRequestStatusSchema,
    approvedEntityId: z.string().nullish(),
    duplicateOfEntityId: z.string().nullish(),
    mergedIntoEntityId: z.string().nullish(),
    rejectionReason: z.string().nullish(),
    adminNotes: z.string().nullish(),
    approvedBy: z.string().nullish(),
    approvedAt: timestamp.nullish(),
    rejectedBy: z.string().nullish(),
    rejectedAt: timestamp.nullish(),
    createdAt: timestamp,
    updatedAt: timestamp,
});

const buckets = z.object({
    pending: count, approved: count, rejected: count, duplicate: count, resolved: count, total: count,
});
const reviewed = z.object({ request: item });
export const catalogRequestResponses = {
    list: paginatedEnvelopeSchema.extend({ data: z.object({ items: z.array(item) }) }),
    detail: successEnvelopeSchema.extend({ data: item }),
    stats: successEnvelopeSchema.extend({
        data: z.object({ total: count, byStatus: buckets, byRequestType: z.record(catalogRequestTypeSchema, buckets) }),
    }),
    approve: successEnvelopeSchema.extend({
        data: reviewed.extend({ approvedEntityId: z.string(), createdCanonicalEntity: z.boolean() }),
    }),
    reject: successEnvelopeSchema.extend({ data: reviewed }),
    merge: successEnvelopeSchema.extend({
        data: reviewed.extend({ duplicateOfEntityId: z.string(), mergedIntoEntityId: z.string() }),
    }),
    bulk: successEnvelopeSchema.extend({
        data: z.object({ results: z.array(z.object({
            id: z.string(), status: z.enum(['success', 'error']), message: z.string().optional(),
        })) }),
    }),
    delete: successEnvelopeSchema.extend({ data: z.object({ id: z.string() }) }),
    bulkDelete: successEnvelopeSchema.extend({ data: z.object({ deletedCount: count }) }),
};

export type CatalogRequestItem = z.output<typeof item>;
export type CatalogRequestData<K extends keyof typeof catalogRequestResponses> =
    z.output<typeof catalogRequestResponses[K]>['data'];
