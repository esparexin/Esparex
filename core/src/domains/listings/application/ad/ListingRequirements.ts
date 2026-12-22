import { isObjectIdInstance, toObjectId } from '../../../../utils/idUtils';
import type mongoose from 'mongoose';
import { AppError } from '../../../../shared-kernel/errors/AppError';
import { validateSparePartsForCategory } from './AdSparePartValidator';
import Brand from '../../../../models/Brand';
import type { AdContext } from '../../../../types';
import { LISTING_TYPE, type ListingTypeValue } from '@esparex/contracts';
import { FeatureFlag, isEnabled } from '../../../../config/featureFlags';
import { validateBrandBelongsToCategory, validateModelBelongsToBrand, validateListingCategoryCapability } from '../../../catalog/application/services/CatalogValidationService';
import { isBusinessPublishedStatus } from '../../../../utils/businessStatus';
import { type PreparedPayload } from './ListingPayload';

const normalizeObjectId = (value: unknown): mongoose.Types.ObjectId | undefined =>
    typeof value === 'string' || isObjectIdInstance(value) ? toObjectId(value) ?? undefined : undefined;

const extractBusinessLocationId = (business: { locationId?: unknown; location?: unknown } | null | undefined): mongoose.Types.ObjectId | undefined =>
    normalizeObjectId(business?.locationId || (typeof business?.location === 'object' && business?.location ? (business.location as { locationId?: unknown }).locationId : undefined));

export async function applyListingRequirements(input: {
    payload: PreparedPayload & Record<string, unknown>;
    source: Record<string, unknown>;
    context: AdContext;
    listingType: ListingTypeValue;
    partial: boolean;
    existing?: Pick<PreparedPayload, 'categoryId' | 'brandId' | 'modelId'>;
}) {
    const { payload, source, context, listingType, partial, existing } = input;
    const fallbackCategoryId = existing?.categoryId;
    // 🛡️ GOVERNANCE: Locked fields check for service updates
    if (listingType === LISTING_TYPE.SERVICE && partial) {
        const { collectImmutableFieldErrors } = await import('../../../../utils/immutableFieldErrors');
        const SERVICE_EDIT_LOCK_MESSAGES: Record<string, string> = {
            categoryId: 'Category cannot be changed while editing a service.',
            brandId: 'Brand cannot be changed while editing a service.',
            modelId: 'Model cannot be changed while editing a service.',
            deviceType: 'Device type cannot be changed while editing a service.',
            deviceModel: 'Device model cannot be changed while editing a service.',
            location: 'Location is fixed to the business profile for services.',
            locationId: 'Location is fixed to the business profile for services.',
            listingType: 'Listing type cannot be changed while editing a service.',
            sellerId: 'Seller cannot be changed while editing a service.',
            businessId: 'Business cannot be changed while editing a service.',
            status: 'Status cannot be changed while editing a service.',
            moderationStatus: 'Moderation status cannot be changed while editing a service.',
            approvedAt: 'Approval metadata cannot be changed while editing a service.',
            approvedBy: 'Approval metadata cannot be changed while editing a service.',
            isDeleted: 'Deletion state cannot be changed while editing a service.',
            deletedAt: 'Deletion state cannot be changed while editing a service.',
            expiresAt: 'Expiry cannot be changed while editing a service.',
        };
        const lockErrors = collectImmutableFieldErrors(source, SERVICE_EDIT_LOCK_MESSAGES);
        if (lockErrors.length > 0) {
            throw new AppError('Validation failed', 400, 'LOCKED_FIELDS', lockErrors);
        }
    }

    // 🛡️ GOVERNANCE: Category capability guard (Type-aware)
    if (payload.categoryId) {
        const catValidation = await validateListingCategoryCapability(payload.categoryId, listingType);
        if (!catValidation.ok) {
            if (listingType === LISTING_TYPE.SERVICE) {
                throw new AppError(
                    catValidation.reason || 'Category does not support services',
                    400,
                    'SERVICE_CATEGORY_UNSUPPORTED',
                    [{ field: 'categoryId', message: catValidation.reason || 'Category does not support services' }]
                );
            }
            throw new AppError(catValidation.reason || `Invalid category for ${listingType}.`, 400);
        }
    }

    // 🛡️ GOVERNANCE: Business account & location validation and locking
    if (listingType === LISTING_TYPE.SERVICE) {
        const business = (source.business ?? context.business) as Record<string, unknown> | undefined;
        if (!partial && (!business || !isBusinessPublishedStatus(String(business.status ?? '')))) {
            throw new AppError('Approved Business Account Required', 403, 'BUSINESS_APPROVAL_REQUIRED');
        }

        if (business) {
            const locId = extractBusinessLocationId(business);
            if (!locId) {
                throw new AppError(
                    'Complete your business profile location before posting a service.',
                    400,
                    'BUSINESS_LOCATION_REQUIRED',
                    [{ field: 'location', message: 'Complete your business profile location before posting a service.' }]
                );
            }
            payload.locationId = locId;
            if (business.location && typeof business.location === 'object') {
                payload.location = {
                    ...(business.location as Record<string, unknown>),
                    locationId: locId.toString(),
                };
            }
        } else if (!partial) {
            throw new AppError(
                'Complete your business profile location before posting a service.',
                400,
                'BUSINESS_LOCATION_REQUIRED',
                [{ field: 'location', message: 'Complete your business profile location before posting a service.' }]
            );
        }
    }

    // 🛡️ GOVERNANCE: Service type resolution & Selection Mode checks
    if (listingType === LISTING_TYPE.SERVICE) {
        const rawServiceTypes = payload.serviceTypeIds ?? source.serviceTypeIds;

        if (!partial || rawServiceTypes !== undefined) {
            const catId = payload.categoryId || fallbackCategoryId;
            if (!catId) {
                throw new AppError('Valid category is required', 400, 'CATEGORY_REQUIRED', [{ field: 'categoryId', message: 'Valid category is required' }]);
            }

            const { resolveServiceTypes } = await import('../../../../utils/serviceTypeResolver');
            const { getCategorySelectionMode } = await import('../../../catalog/application/services/CatalogValidationService');

            const resolvedServiceTypes = await resolveServiceTypes(rawServiceTypes, catId);
            const selectionMode = await getCategorySelectionMode(catId);

            if (selectionMode === 'single' && resolvedServiceTypes.serviceTypeIds.length > 1) {
                throw new AppError(
                    'This category only allows selecting a single service type',
                    400,
                    'SERVICE_TYPE_SELECTION_MODE',
                    [{ field: 'serviceTypeIds', message: 'This category only allows selecting a single service type' }]
                );
            }

            if (resolvedServiceTypes.serviceTypeIds.length === 0) {
                throw new AppError(
                    'At least one valid service type is required for this category',
                    400,
                    'SERVICE_TYPE_REQUIRED',
                    [{ field: 'serviceTypeIds', message: 'At least one valid service type is required for this category' }]
                );
            }

            payload.serviceTypeIds = resolvedServiceTypes.serviceTypeIds.map((id) => String(id));
        }
    }

    if (listingType === LISTING_TYPE.SPARE_PART && !payload.sparePartId) {
        throw new AppError('A valid spare part from the catalog is required for spare part listings.', 400);
    }

    // Validate the resulting tuple on edits without rewriting omitted fields.
    if (payload.categoryId !== undefined || payload.brandId !== undefined || payload.modelId !== undefined) {
        const categoryId = payload.categoryId ?? fallbackCategoryId;
        const brandId = payload.brandId ?? existing?.brandId;
        const modelId = payload.modelId ?? existing?.modelId;
        if (!categoryId) throw new AppError('A category is required.', 400);
        if (brandId) {
            const result = await validateBrandBelongsToCategory(brandId, categoryId);
            if (!result.ok) {
                const message = result.reason || 'Brand does not belong to the selected category';
                throw new AppError(message, 400, 'INVALID_BRAND_CATEGORY_COMBO', [{ field: 'brandId', message }]);
            }
        }
        if (modelId) {
            if (!brandId) throw new AppError('A brand is required for the selected model.', 400);
            const result = await validateModelBelongsToBrand(modelId, brandId, categoryId);
            if (!result.ok) {
                const message = result.reason || 'Invalid model for brand.';
                throw new AppError(message, 400, 'INVALID_MODEL_CATEGORY_COMBO', [{ field: 'modelId', message }]);
            }
        }
    }

    if (Array.isArray(payload.sparePartIds) && payload.sparePartIds.length > 0) {
        const cat = payload.categoryId || fallbackCategoryId;
        if (!cat) throw new AppError('Category required for spare parts.', 400);
        const validParts = await validateSparePartsForCategory(payload.sparePartIds, cat);

        if (await isEnabled(FeatureFlag.ENABLE_SPAREPARTS_SNAPSHOT)) {
            const brandIds = validParts.map((p) => p.brandId).filter(Boolean) as import('mongoose').Types.ObjectId[];
            const brands = await Brand.find({ _id: { $in: brandIds } }).select('_id name').lean();
            const brandMap = new Map(brands.map((b) => [String(b._id), b.name]));
            payload.sparePartsSnapshot = validParts.map((part) => ({
                _id: part._id,
                name: part.name,
                brand: part.brandId ? brandMap.get(String(part.brandId)) : undefined
            }));
        }
    }
}
