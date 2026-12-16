import Ad from '../../../../models/Ad';
import { LISTING_STATUS } from '@esparex/contracts';
import { LISTING_TYPE_VALUES, ListingTypeValue } from '@esparex/contracts';
import { buildPublicAdFilter } from '../../../../utils/FeedVisibilityGuard';

export const MODERATION_STATUSES = [
    LISTING_STATUS.PENDING,
    LISTING_STATUS.LIVE,
    LISTING_STATUS.ACTIVE,
    LISTING_STATUS.APPROVED,   // deprecated alias — kept for backward compat with old DB records
    LISTING_STATUS.REJECTED,
    LISTING_STATUS.EXPIRED,
    LISTING_STATUS.SOLD,
    LISTING_STATUS.DEACTIVATED,
] as const;

export type ModerationStatus = (typeof MODERATION_STATUSES)[number];

export type ModerationListingType = ListingTypeValue;

export type PublicLiveListingCounts = {
    total: number;
    byListingType: Record<ModerationListingType, number>;
};

export const isModerationStatus = (status: string): status is ModerationStatus =>
    MODERATION_STATUSES.includes(status as ModerationStatus);

type RawAggregationRow = {
    _id: {
        listingType: ModerationListingType;
        status: ModerationStatus;
    };
    count: number;
};

const createEmptyStatusMap = (): Record<ModerationStatus, number> => ({
    pending: 0,
    live: 0,
    active: 0,
    approved: 0,
    rejected: 0,
    expired: 0,
    sold: 0,
    deactivated: 0,
});

type ModerationCounts = { total: number } & Record<ModerationStatus, number>;

const createEmptyCounts = (): ModerationCounts => ({
    total: 0,
    ...createEmptyStatusMap(),
});

const createEmptyListingTypeCounts = (): Record<ModerationListingType, number> => ({
    ad: 0,
    service: 0,
    spare_part: 0,
});

export const getModerationCounts = async (listingType?: ModerationListingType) => {
    const publicLiveCounts = await getPublicLiveListingCounts(listingType);

    const match: Record<string, unknown> = {
        isDeleted: { $ne: true },
        status: { $in: [...MODERATION_STATUSES] },
    };

    if (listingType) {
        match.listingType = listingType;
    }

    const now = new Date();
    const spotlightMatch: Record<string, unknown> = {
        ...buildPublicAdFilter(),
        isSpotlight: true,
        spotlightExpiresAt: { $gt: now },
    };

    if (listingType) {
        spotlightMatch.listingType = listingType;
    }

    const [rows, spotlight] = await Promise.all([
        Ad.aggregate<RawAggregationRow>([
            { $match: match },
            {
                $group: {
                    _id: {
                        listingType: { $ifNull: ['$listingType', 'ad'] },
                        status: '$status',
                    },
                    count: { $sum: 1 },
                },
            },
        ]),
        Ad.countDocuments(spotlightMatch),
    ]);

    const byListingType: Record<ModerationListingType, ReturnType<typeof createEmptyCounts>> = {
        ad: createEmptyCounts(),
        service: createEmptyCounts(),
        spare_part: createEmptyCounts(),
    };

    const byStatus = createEmptyStatusMap();
    let total = 0;

    rows.forEach((row) => {
        const type = row._id.listingType;
        const status = row._id.status;

        if (!LISTING_TYPE_VALUES.includes(type)) return;
        if (!isModerationStatus(status)) return;

        byListingType[type][status] += row.count;
        byListingType[type].total += row.count;

        byStatus[status] += row.count;
        total += row.count;
    });

byStatus.live = publicLiveCounts.total;
for (const type of LISTING_TYPE_VALUES) {
    byListingType[type].live = publicLiveCounts.byListingType[type];
}

    return {
        total,
        pending: byStatus.pending,
        live: byStatus.live,
        active: byStatus.active,
        approved: byStatus.approved,
        rejected: byStatus.rejected,
        expired: byStatus.expired,
        sold: byStatus.sold,
        deactivated: byStatus.deactivated,
        spotlight,
        byStatus,
        byListingType,
    };
};

type PublicLiveAggregationRow = {
_id: ModerationListingType;
count: number;
};

const getPublicLiveListingCounts = async (listingType?: ModerationListingType): Promise<PublicLiveListingCounts> => {
const match: Record<string, unknown> = {
    ...buildPublicAdFilter(),
};

if (listingType) {
    match.listingType = listingType;
}

const rows = await Ad.aggregate<PublicLiveAggregationRow>([
    {
        $match: match,
    },
    {
        $group: {
            _id: { $ifNull: ['$listingType', 'ad'] },
            count: { $sum: 1 },
        },
    },
]);

const byListingType = createEmptyListingTypeCounts();
let total = 0;

for (const row of rows) {
    if (!LISTING_TYPE_VALUES.includes(row._id)) {
        continue;
    }
    byListingType[row._id] += row.count;
    total += row.count;
}

return {
    total,
    byListingType,
};
};
