import { escapeRegExp } from '../../../../utils/stringUtils';
import { CATALOG_PUBLIC_VISIBILITY_QUERY } from './CatalogValidationService';
import CatalogRequest from '../../../../models/CatalogRequest';
import Brand from '../../../../models/Brand';
import Model from '../../../../models/Model';
import type { CatalogRequestData, CatalogRequestPayload, CatalogRequestStatus, CatalogRequestType } from '@esparex/contracts';
import { normalizeCatalogCanonicalName } from '../../../../utils/catalogGovernance';

export const findOrCreateCatalogRequest = async (payload: CatalogRequestPayload) => {
    const parentBrandId = payload.requestType === 'model' ? payload.parentBrandId : undefined;
    const dedupeQuery = {
        requestType: payload.requestType,
        categoryId: payload.categoryId,
        // MongoDB matches both missing and explicitly null references in this lookup.
        parentBrandId: parentBrandId ?? null,
        $or: [
            { canonicalName: payload.canonicalName },
            { normalizedName: payload.canonicalName },
        ],
        status: 'pending' as const,
    };

    const existingPending = await CatalogRequest.findOne(dedupeQuery);

    if (existingPending) {
        const isAlreadyRequester =
            existingPending.requestedByUsers?.some(
                (u) => String(u) === String(payload.requestedBy)
            ) || String(existingPending.requestedBy) === String(payload.requestedBy);

        const updateOp: Record<string, unknown> = {
            $addToSet: { requestedByUsers: payload.requestedBy },
        };
        if (!isAlreadyRequester) {
            updateOp.$inc = { requestCount: 1 };
        }

        const updated = await CatalogRequest.findByIdAndUpdate(
            existingPending._id,
            updateOp,
            { returnDocument: 'after' }
        );

        return { request: updated ?? existingPending, isNew: false };
    }

    const createdRequest = await CatalogRequest.create({
        requestType: payload.requestType,
        categoryId: payload.categoryId,
        parentBrandId,
        listingId: payload.listingId,
        requestedName: payload.requestedName,
        canonicalName: payload.canonicalName,
        normalizedName: payload.canonicalName,
        slug: payload.slug,
        requestedBy: payload.requestedBy,
        requestedByUsers: [payload.requestedBy],
        requestCount: 1,
        status: 'pending',
    });

    return { request: createdRequest, isNew: true };
};

// Preserve the original ID if a previously linked document is no longer available.
const preserveReference = (doc: unknown, id: unknown) => doc ?? id;
const requestReferences = [
    { path: 'requestedBy', select: 'firstName lastName email mobile', transform: preserveReference },
    { path: 'categoryId', select: 'name slug', transform: preserveReference },
    { path: 'parentBrandId', select: 'name slug', transform: preserveReference },
];

export const getCatalogRequests = async (filter: Record<string, unknown>, skip: number, limit: number, populateRequestedBy = false) => {
    const query = CatalogRequest.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit);
    if (populateRequestedBy) query.populate(requestReferences);

    const [items, total] = await Promise.all([
        query,
        CatalogRequest.countDocuments(filter),
    ]);

    return { items, total };
};

export const getCatalogRequestById = async (id: string, populateRequestedBy = false) => {
    const query = CatalogRequest.findById(id);
    if (populateRequestedBy) query.populate(requestReferences);

    return await query;
};

export const deleteCatalogRequestById = async (id: string) => {
    return CatalogRequest.findByIdAndDelete(id);
};

export const bulkDeleteCatalogRequests = async (requestIds: string[]) => {
    const result = await CatalogRequest.deleteMany({ _id: { $in: requestIds } });
    return { deletedCount: result.deletedCount };
};

export const getCatalogRequestStats = async (match: Record<string, unknown>) => {
    const [groupedCounts, totalCount] = await Promise.all([
        CatalogRequest.aggregate<{
            _id: { requestType: CatalogRequestType; status: CatalogRequestStatus };
            count: number;
        }>([
            { $match: match },
            {
                $group: {
                    _id: {
                        requestType: '$requestType',
                        status: '$status',
                    },
                    count: { $sum: 1 },
                },
            },
        ]),
        CatalogRequest.countDocuments(match),
    ]);

    const buckets = () => ({ pending: 0, approved: 0, rejected: 0, duplicate: 0, resolved: 0, total: 0 });
    const stats: CatalogRequestData<'stats'> = {
        total: totalCount,
        byStatus: buckets(),
        byRequestType: { brand: buckets(), model: buckets() },
    };
    for (const { _id: { requestType, status }, count } of groupedCounts) {
        const key = status === 'merged' ? 'duplicate' : status;
        for (const bucket of [stats.byStatus, stats.byRequestType[requestType]]) {
            bucket[key] += count;
            bucket.total += count;
        }
    }
    return stats;
};

// Older rows can lack canonicalName. Match whole names only, preserving variant punctuation.
const submissionIdentity = (categoryId: string, canonicalName: string) => ({
    ...CATALOG_PUBLIC_VISIBILITY_QUERY,
    categoryIds: categoryId,
    $or: [
        { canonicalName },
        { canonicalName: { $in: [null, ''] }, name: new RegExp(`^${escapeRegExp(canonicalName).replaceAll(' ', '\\s+')}$`, 'i') },
    ],
});

export const resolveCatalogRequestsForSubmission = async (params: {
    categoryId: string;
    brandId?: string;
    customBrandName?: string;
    modelId?: string;
    customModelName?: string;
    userId: string;
}): Promise<{
    brandId?: string;
    pendingBrandRequestId?: string;
    modelId?: string;
    pendingModelRequestId?: string;
}> => {
    let resolvedBrandId = params.brandId;
    let pendingBrandRequestId: string | undefined;
    let resolvedModelId = params.modelId;
    let pendingModelRequestId: string | undefined;

    // Handle proposed custom brand
    if (!resolvedBrandId && params.customBrandName && params.customBrandName.trim().length > 0) {
        const trimmedBrand = params.customBrandName.trim();
        const canonicalBrand = normalizeCatalogCanonicalName(trimmedBrand);

        // 1. Canonical DB Pre-Check: If brand already exists in category, re-bind and skip request creation
        const existingBrand = await Brand.findOne(submissionIdentity(params.categoryId, canonicalBrand));

        if (existingBrand) {
            resolvedBrandId = String(existingBrand._id);
        } else {
            const brandRequest = await findOrCreateCatalogRequest({
                requestType: 'brand',
                categoryId: params.categoryId,
                requestedName: trimmedBrand,
                canonicalName: canonicalBrand,
                slug: `brand-request-${Date.now()}`,
                requestedBy: params.userId,
            });
            pendingBrandRequestId = String(brandRequest.request._id);
        }
    }

    // Handle proposed custom model
    if (!resolvedModelId && params.customModelName && params.customModelName.trim().length > 0) {
        const trimmedModel = params.customModelName.trim();
        const canonicalModel = normalizeCatalogCanonicalName(trimmedModel);

        // 2. Canonical DB Pre-Check: If model already exists under parent brand, re-bind and skip request creation
        let existingModel = null;
        if (resolvedBrandId) {
            existingModel = await Model.findOne({
                brandId: resolvedBrandId,
                ...submissionIdentity(params.categoryId, canonicalModel),
            });
        }

        if (existingModel) {
            resolvedModelId = String(existingModel._id);
        } else {
            const modelRequest = await findOrCreateCatalogRequest({
                requestType: 'model',
                categoryId: params.categoryId,
                parentBrandId: resolvedBrandId,
                requestedName: trimmedModel,
                canonicalName: canonicalModel,
                slug: `model-request-${Date.now()}`,
                requestedBy: params.userId,
            });
            pendingModelRequestId = String(modelRequest.request._id);
        }
    }

    return {
        brandId: resolvedBrandId,
        pendingBrandRequestId,
        modelId: resolvedModelId,
        pendingModelRequestId,
    };
};

export const linkListingToCatalogRequests = async (
    requestIds: string[],
    listingId: string
): Promise<void> => {
    if (!requestIds || requestIds.length === 0 || !listingId) return;
    await CatalogRequest.updateMany(
        { _id: { $in: requestIds } },
        { $set: { listingId } }
    );
};

