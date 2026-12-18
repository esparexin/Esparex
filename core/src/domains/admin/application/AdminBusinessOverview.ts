import Business from '../../../models/Business';
import { GOVERNANCE, MS_IN_DAY } from '../../../config/constants';
import { publishedBusinessStatusQuery } from '../../../utils/businessStatus';
import { BUSINESS_STATUS } from '@esparex/contracts';

export const getBusinessOverview = async () => {
    const now = new Date();
    const thirtyDaysFromNow = new Date(Date.now() + GOVERNANCE.BUSINESS.AUTO_EXPIRE_CHECK_DAYS * MS_IN_DAY);
    const threeDaysFromNow = new Date(Date.now() + 3 * MS_IN_DAY);
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const [facetResults, timeline, topCities] = await Promise.all([
        Business.aggregate([
            {
                $facet: {
                    total: [{ $match: { isDeleted: { $ne: true } } }, { $count: 'count' }],
                    live: [{ $match: { status: BUSINESS_STATUS.LIVE, isDeleted: { $ne: true } } }, { $count: 'count' }],
                    pending: [{ $match: { status: BUSINESS_STATUS.PENDING, isDeleted: { $ne: true } } }, { $count: 'count' }],
                    suspended: [{ $match: { status: BUSINESS_STATUS.SUSPENDED, isDeleted: { $ne: true } } }, { $count: 'count' }],
                    rejected: [{ $match: { status: BUSINESS_STATUS.REJECTED, isDeleted: { $ne: true } } }, { $count: 'count' }],
                    expired: [{ $match: { status: BUSINESS_STATUS.EXPIRED, isDeleted: { $ne: true } } }, { $count: 'count' }],
                    deactivated: [{ $match: { status: BUSINESS_STATUS.DEACTIVATED, isDeleted: { $ne: true } } }, { $count: 'count' }],
                    deleted: [{ $match: { isDeleted: true } }, { $count: 'count' }],
                    expiringSoon: [
                        {
                            $match: {
                                status: publishedBusinessStatusQuery,
                                expiresAt: { $lte: thirtyDaysFromNow, $gte: now },
                                isDeleted: { $ne: true }
                            }
                        },
                        { $count: 'count' }
                    ],
                    expiringIn3Days: [
                        {
                            $match: {
                                status: publishedBusinessStatusQuery,
                                expiresAt: { $lte: threeDaysFromNow, $gte: now },
                                isDeleted: { $ne: true }
                            }
                        },
                        { $count: 'count' }
                    ]
                }
            }
        ]),
        Business.aggregate([
            { $match: { createdAt: { $gte: sevenDaysAgo }, isDeleted: { $ne: true } } },
            { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
            { $sort: { _id: 1 } }
        ]),
        Business.aggregate([
            { $match: { isDeleted: { $ne: true }, 'location.city': { $exists: true, $ne: '' } } },
            { $group: { _id: '$location.city', count: { $sum: 1 } } },
            { $sort: { count: -1, _id: 1 } },
            { $limit: 5 },
            { $project: { _id: 0, city: '$_id', count: 1 } }
        ])
    ]);

    const res = facetResults[0] || {};
    const extractCount = (arr?: Array<{ count: number }>) => arr?.[0]?.count ?? 0;

    return {
        total: extractCount(res.total),
        pending: extractCount(res.pending),
        live: extractCount(res.live),
        suspended: extractCount(res.suspended),
        rejected: extractCount(res.rejected),
        expired: extractCount(res.expired),
        deactivated: extractCount(res.deactivated),
        deleted: extractCount(res.deleted),
        expiringSoon: extractCount(res.expiringSoon),
        expiringIn3Days: extractCount(res.expiringIn3Days),
        analytics: { timeline, topCities }
    };
};
