import { Ad } from './_shared/adServiceBase';

export interface ListingStatusGroup { _id: { listingType: string; status: string }; count: number }

/**
 * Returns a full breakdown of moderation status counts per listing type.
 * Aggregates in one pass for performance.
 */
export const computeModerationSummaryByType = async () => {
    const results = await Ad.aggregate<ListingStatusGroup>([
        { $match: { isDeleted: { $ne: true } } },
        {
            $group: {
                _id: {
                    listingType: { $ifNull: ['$listingType', 'ad'] },
                    status: '$status'
                },
                count: { $sum: 1 }
            }
        }
    ]);

    const summary: Record<string, Record<string, number>> = {
        ad: { total: 0 },
        service: { total: 0 },
        spare_part: { total: 0 }
    };

    results.forEach(res => {
        const type = res._id.listingType;
        const status = res._id.status;
        if (!summary[type]) summary[type] = { total: 0 };
        const typeSummary = summary[type];
        typeSummary[status] = res.count;
        typeSummary.total = (typeSummary.total ?? 0) + res.count;

    });

    return summary;
};
