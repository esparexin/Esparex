import type mongoose from 'mongoose';
import { Report, LISTING_STATUS } from './_shared/adServiceBase';
import { getStatusMatchCriteria } from '../../../../utils/statusQueryMapper';

export const getReportedAdsAggregation = async (
    filters: { status?: string; reason?: string; search?: string; adStatus?: string },
    pagination: { skip: number; limit: number }
) => {
    const { status, reason, search, adStatus } = filters;
    const { skip, limit } = pagination;

    const matchQuery: Record<string, unknown> = {};
    if (status && status !== 'all') matchQuery.status = status;
    if (reason && reason !== 'all') matchQuery.reason = reason;

    const pipeline: mongoose.PipelineStage[] = [
        { $match: matchQuery },
        {
            $group: {
                _id: '$adId',
                reportCount: { $sum: 1 },
                reports: { $push: '$$ROOT' },
                latestReportAt: { $max: '$createdAt' }
            }
        },
        {
            $lookup: {
                from: 'ads',
                localField: '_id',
                foreignField: '_id',
                as: 'adDetails'
            }
        },
        { $unwind: { path: '$adDetails', preserveNullAndEmptyArrays: true } },
        ...(adStatus && adStatus !== 'all' ? [{
            $match: {
                'adDetails.status': getStatusMatchCriteria(adStatus)
            }
        }] : []),
        {
            $lookup: {
                from: 'users',
                localField: 'adDetails.sellerId',
                foreignField: '_id',
                as: 'sellerDetails'
            }
        },
        { $unwind: { path: '$sellerDetails', preserveNullAndEmptyArrays: true } },
        ...(search ? [{
            $match: {
                $or: [
                    { 'adDetails.title': { $regex: String(search), $options: 'i' } },
                    { 'reports.adTitle': { $regex: String(search), $options: 'i' } },
                    { 'reports.description': { $regex: String(search), $options: 'i' } }
                ]
            }
        }] : []),
        {
            $addFields: {
                isAutoHidden: { $eq: ['$adDetails.moderationStatus', LISTING_STATUS.REJECTED] }
            }
        },
        {
            $sort: {
                isAutoHidden: -1,
                reportCount: -1,
                latestReportAt: -1
            }
        }
    ];

    interface ReportDoc {
        _id: unknown;
        adTitle?: string;
        reason: string;
        status: string;
        createdAt: Date;
        reportedBy?: unknown;
    }
    interface ReportGroupDoc {
        _id: unknown;
        reportCount: number;
        reports: ReportDoc[];
        adDetails: unknown;
        isAutoHidden: boolean;
    }

    const [results, totalResults] = await Promise.all([
        Report.aggregate<ReportGroupDoc>([...pipeline, { $skip: skip }, { $limit: limit }]),
        Report.aggregate<{ count: number }>([...pipeline, { $count: 'count' }])
    ]);

    const total = totalResults[0]?.count ?? 0;

    const transformedData = results.map(group => {
        const latestReport = group.reports[group.reports.length - 1];
        return {
            id: String(group._id),
            reportId: String(latestReport._id),
            reason: latestReport.reason,
            status: latestReport.status,
            ad: group.adDetails || (latestReport.adTitle ? { title: latestReport.adTitle } : undefined),
            reportedAt: latestReport.createdAt,
            reporter: group.reports.map((r) => r.reportedBy),
            reportCount: group.reportCount,
            isAutoHidden: group.isAutoHidden
        };
    });

    return { data: transformedData, total };
};
