import { generateId } from '../../../../utils/idUtils';
import Business from '../../../../models/Business';
import User from '../../../../models/User';
import { AppError } from '../../../../shared-kernel/errors/AppError';
import { normalizeLocation } from "../../../../services/location/LocationNormalizer";
import { BUSINESS_STATUS } from '@esparex/contracts';
import { processImages } from '../../../../utils/imageProcessor';
import { tryLocalAutoApproveBusiness } from '../../../../services/business/BusinessLifecycleService';
import { asBusinessDocView, getUniquenessConditions, toStringArray, toImageUrls, normalizeDocuments, buildBusinessLocationPayload, BusinessPayload, BusinessLocationInput, DEFAULT_BUSINESS_TYPES, cleanupRemovedS3Objects } from '../../../../services/business/BusinessUtils';

export function getConflictFieldName(
    existing: { mobile?: string; email?: string; gstNumber?: string; registrationNumber?: string },
    { mobile, email, gst, reg }: { mobile?: string; email?: string; gst?: string; reg?: string }
): string {
    if (existing.mobile === mobile) return 'Phone number';
    if (existing.email === email) return 'Email';
    if (existing.gstNumber === gst) return 'GST number';
    if (existing.registrationNumber === reg) return 'Registration number';
    return 'business details';
}

export const registerBusiness = async (data: BusinessPayload, userId: string) => {
    let business = await Business.findOne({ userId });
    const businessView = asBusinessDocView(business);

    const {
        conditions: uniquenessConditions,
        normalizedMobile,
        normalizedEmail,
        normalizedGst,
        normalizedRegistration
    } = getUniquenessConditions(data);

    const existingChecks = uniquenessConditions.length > 0
        ? await Business.findOne({
            _id: { $ne: business?._id },
            $or: uniquenessConditions
        })
        : null;

    if (existingChecks) {
        const field = getConflictFieldName(existingChecks, {
            mobile: normalizedMobile, email: normalizedEmail, gst: normalizedGst, reg: normalizedRegistration,
        });
        throw new AppError(`${field} is already registered with another business account.`, 409, 'BUSINESS_ALREADY_EXISTS');
    }

    const bId = business?._id?.toString() || generateId();
    const shopImagesInput = toStringArray(data.images);
    const resolvedShopImages =
        shopImagesInput.length > 0
            ? toImageUrls(await processImages(shopImagesInput, `businesses/${bId}`))
            : toStringArray(businessView.images);

    if (shopImagesInput.length > 0 && resolvedShopImages.length === 0) {
        throw new AppError('Business image upload failed. Please retry.', 502);
    }

    const documents = await normalizeDocuments(data.documents, bId, businessView.documents);

    const incomingLocation: BusinessLocationInput =
        data.location && typeof data.location === 'object' ? data.location : {};
    const normalizedLocation = await normalizeLocation({
        locationId: incomingLocation.locationId,
        city: incomingLocation.city,
        state: incomingLocation.state,
        country: incomingLocation.country,
        display: incomingLocation.display,
        coordinates: incomingLocation.coordinates,
        address: incomingLocation.address,
        pincode: incomingLocation.pincode
    }, {
        requireLocationId: false,
        defaultCountry: 'India',
    });

    const allowed = [
        'name', 'description', 'businessTypes',
        'email', 'website', 'gstNumber', 'registrationNumber',
        'workingHours', 'branding'
    ];
    const safePayload: Record<string, unknown> = { userId };
    allowed.forEach(k => { if (data[k] !== undefined) safePayload[k] = data[k]; });

    safePayload.mobile = data.mobile || businessView.mobile;
    if (normalizedEmail) safePayload.email = normalizedEmail;
    if (normalizedGst) safePayload.gstNumber = normalizedGst;
    if (normalizedRegistration) safePayload.registrationNumber = normalizedRegistration;

    if (!Array.isArray(safePayload.businessTypes) || safePayload.businessTypes.length === 0) {
        safePayload.businessTypes =
            Array.isArray(businessView.businessTypes) && businessView.businessTypes.length > 0
                ? businessView.businessTypes
                : [...DEFAULT_BUSINESS_TYPES];
    }

    safePayload.images = resolvedShopImages;
    safePayload.documents = documents;

    const resolvedLocationPayload = buildBusinessLocationPayload({
        currentLocation: businessView.location,
        incomingLocation,
        normalizedLocation,
        fallbackLocationId: businessView.locationId,
    });

    safePayload.locationId = resolvedLocationPayload.locationId;
    safePayload.location = resolvedLocationPayload.location;
    safePayload.status = BUSINESS_STATUS.PENDING;
    safePayload.isDeleted = false;

    if (business) {
        await Promise.all([
            cleanupRemovedS3Objects(businessView.images, resolvedShopImages),
            cleanupRemovedS3Objects(businessView.documents, documents),
        ]);
    }

    if (business) {
        business = await Business.findByIdAndUpdate(business._id, { $set: safePayload }, { returnDocument: 'after' });
    } else {
        business = await Business.create(safePayload);
    }

    await User.findByIdAndUpdate(userId, { $set: { businessId: business?._id } });
    return tryLocalAutoApproveBusiness(business, userId);
};
