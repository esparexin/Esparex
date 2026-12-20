import { escapeRegExp } from '../../../../utils/stringUtils';
import type { AdminLogFn } from '../../../../utils/adminLogger';
import Business from '../../../../models/Business';
import Ad from '../../../../models/Ad';
import { BUSINESS_STATUS, LISTING_STATUS, LISTING_TYPE, ACTOR_TYPE } from '@esparex/contracts';
import type { ActorMetadata } from '@esparex/contracts';
import { mutateStatuses, mutateStatus } from '../../../listings/application/lifecycle/StatusMutationService';
import { AppError } from '../../../../shared-kernel/errors/AppError';
import * as businessLifecycleService from '../../../identity/application/business/BusinessLifecycleService';
import logger from '../../../../utils/logger';
import { getAdminBusinessAccountsData, transformBusinessDocs } from './helpers';

export { getBusinessOverview } from '../AdminBusinessOverview';
export const getAdminBusinessAccounts = async (params: {
    status?: string;
    locationId?: string;
    search?: string;
    expiringIn3Days?: string;
    warningSent?: string;
    warningNotSent?: string;
    skip: number;
    limit: number;
    includeDeleted?: string;
}) => {
    const { adminQuery } = await getAdminBusinessAccountsData(params);

    if (params.search) {
        const safeSearch = escapeRegExp(params.search);
        adminQuery.$or = [
            { name: { $regex: safeSearch, $options: 'i' } },
            { email: { $regex: safeSearch, $options: 'i' } },
            { mobile: { $regex: safeSearch, $options: 'i' } },
            { 'location.city': { $regex: safeSearch, $options: 'i' } },
        ];
    }

    const shouldIncludeDeleted = params.status === BUSINESS_STATUS.DELETED || params.status === 'all' || params.includeDeleted === 'true';

    const [rawItems, total] = await Promise.all([
        Business.find(adminQuery)
            .skip(params.skip)
            .limit(params.limit)
            .sort({ createdAt: -1 })
            .populate('userId')
            .setOptions(shouldIncludeDeleted ? { withDeleted: true } : {}),
        Business.countDocuments(adminQuery)
            .setOptions(shouldIncludeDeleted ? { withDeleted: true } : {}),
    ]);

    const items = transformBusinessDocs(rawItems);
    return { items, total };
};

export const getAdminBusinessById = async (id: string) => Business.findOne({ _id: id }).setOptions({ withDeleted: true }).populate('userId');

export const findBusinessForAdmin = async (id: string) => Business.findById(id);

export const cascadeExpireBusinessListings = async (businessId: unknown, actor: { type?: string; id?: string }, reason: string) => {
    const nid = typeof businessId === 'string' && businessId.trim() ? businessId.trim() : businessId?.toString?.();
    if (!nid) return 0;
    const na: ActorMetadata = { type: (actor.type === ACTOR_TYPE.ADMIN || actor.type === ACTOR_TYPE.SYSTEM) ? actor.type : ACTOR_TYPE.USER, id: actor.id };
    const listings = await Ad.find({ businessId: nid, status: { $ne: LISTING_STATUS.EXPIRED } }).select('_id listingType');
    if (listings.length > 0) await mutateStatuses(listings.map((l) => ({ domain: l.listingType === LISTING_TYPE.SERVICE ? LISTING_TYPE.SERVICE : l.listingType === LISTING_TYPE.SPARE_PART ? 'spare_part_listing' : LISTING_TYPE.AD, entityId: l._id.toString(), toStatus: LISTING_STATUS.EXPIRED, actor: na, reason })));
    return listings.length;
};

export const approveAdminBusiness = async (id: string, actorId: string, logFn: AdminLogFn) => {
    const business = await businessLifecycleService.approveBusiness(id, actorId);
    if (!business) throw new AppError('Business not found', 404);
    await logFn('APPROVE_BUSINESS', 'Business', id, { expiresAt: business.expiresAt });
    const { dispatchTemplatedNotification } = await import('../../../notifications/application/NotificationService');
    const { renderBusinessApprovedEmail } = await import('../../../notifications/templates/EmailLayout');
    const { getFrontendAppUrl } = await import('../../../../utils/appUrl');
    const { recalculateTrustScore } = await import('../../../trust');
    const { assignDefaultPlan } = await import('../../../identity/application/business/BusinessSubscriptionService');

    const userIdStr = String(business.userId ?? '');
    const businessIdStr = String(business._id ?? '');
    const businessName = String(business.name ?? '');
    const businessEmail = typeof business.email === 'string' && business.email.includes('@') ? business.email : undefined;

    const emailHtml = renderBusinessApprovedEmail({
        businessName,
        manageUrl: `${getFrontendAppUrl()}/account/business`,
    });

    await dispatchTemplatedNotification(
        userIdStr,
        'BUSINESS_STATUS',
        'BUSINESS_APPROVED',
        { name: businessName },
        {
            businessId: businessIdStr,
            status: String(BUSINESS_STATUS.LIVE),
            channels: ['in-app', 'push', 'email'],
            email: businessEmail,
            emailHtml,
            emailSubject: 'Your Business Profile is Approved — Esparex',
        }
    );

    // Assign default business plan dynamically (wrapped so errors don't block approval)
    try {
        await assignDefaultPlan(userIdStr);
    } catch (planErr) {
        logger.error('Failed to assign default business plan on approval', {
            businessId: id,
            userId: business.userId,
            error: planErr instanceof Error ? planErr.message : String(planErr)
        });
    }

    setImmediate(() => void recalculateTrustScore(userIdStr).catch(() => {}));
    return business;
};

export const rejectAdminBusiness = async (id: string, reason: string, actorId: string, logFn: AdminLogFn) => {
    if (!reason) throw new AppError('Rejection reason is required', 400);
    const business = await businessLifecycleService.rejectBusiness(id, reason, actorId);
    if (!business) throw new AppError('Business not found', 404);
    await logFn('REJECT_BUSINESS', 'Business', id, { reason });
    const { dispatchTemplatedNotification } = await import('../../../notifications/application/NotificationService');
    const { renderBusinessRejectedEmail } = await import('../../../notifications/templates/EmailLayout');
    const { getFrontendAppUrl } = await import('../../../../utils/appUrl');

    const userIdStr = String(business.userId ?? '');
    const businessIdStr = String(business._id ?? '');
    const businessName = String(business.name ?? '');
    const businessEmail = typeof business.email === 'string' && business.email.includes('@') ? business.email : undefined;

    const emailHtml = renderBusinessRejectedEmail({
        businessName,
        rejectionReason: reason,
        applyUrl: `${getFrontendAppUrl()}/account/business/apply`,
    });

    await dispatchTemplatedNotification(
        userIdStr,
        'BUSINESS_STATUS',
        'BUSINESS_REJECTED',
        { name: businessName, reason },
        {
            businessId: businessIdStr,
            status: String(BUSINESS_STATUS.REJECTED),
            channels: ['in-app', 'push', 'email'],
            email: businessEmail,
            emailHtml,
            emailSubject: 'Business Application Update — Esparex',
        }
    );
    await cascadeExpireBusinessListings(business._id, { type: ACTOR_TYPE.ADMIN, id: actorId }, `Cascaded from business rejection: ${reason}`);
    return business;
};

export const expireAdminBusiness = async (id: string, actorId: string, logFn: AdminLogFn) => {
    const business = await Business.findById(id);
    if (!business) throw new AppError('Business not found', 404);
    const actor: ActorMetadata = { type: ACTOR_TYPE.ADMIN, id: actorId };
    await mutateStatus({ domain: 'business', entityId: id, toStatus: BUSINESS_STATUS.EXPIRED, actor, reason: 'Manual expiry by admin' });
    const count = await cascadeExpireBusinessListings(business._id, actor, 'Cascaded from admin manual expiry');
    await logFn('EXPIRE_BUSINESS', 'Business', id, { cascadedListings: count });
    const { dispatchTemplatedNotification } = await import('../../../notifications/application/NotificationService');
    const { renderBusinessExpiredEmail } = await import('../../../notifications/templates/EmailLayout');
    const { getFrontendAppUrl } = await import('../../../../utils/appUrl');
    const businessName = String(business.name ?? '');
    const businessEmail = typeof business.email === 'string' && business.email.includes('@') ? business.email : undefined;
    const emailHtml = renderBusinessExpiredEmail({
        businessName,
        renewUrl: `${getFrontendAppUrl()}/account/business`,
    });
    await dispatchTemplatedNotification(
        business.userId.toString(),
        'BUSINESS_STATUS',
        'BUSINESS_EXPIRED',
        { name: businessName },
        {
            businessId: id,
            status: BUSINESS_STATUS.EXPIRED,
            channels: ['in-app', 'push', 'email'],
            email: businessEmail,
            emailHtml,
            emailSubject: 'Your Business Subscription Has Expired — Esparex',
        }
    );
    return Business.findById(id).lean();
};
