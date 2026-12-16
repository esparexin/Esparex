import { Request, Response } from "express";
import mongoose from "mongoose";
import { getNotificationHistory, searchNotificationRecipients } from "@esparex/core/domains/notifications";
import { getPaginationParams, sendAdminError, sendSuccessResponse } from '../../utils/adminBaseController';
import { type INotificationLog } from "@esparex/core";
import { type IScheduledNotification } from "@esparex/core";
import { respond } from "../../utils/respond";
import { escapeRegExp } from "@esparex/core";

export type AdminNotificationTargetType = "all" | "topic" | "users";

type HistoryRecord = {
    id: string;
    title: string;
    body: string;
    type: string;
    targetType: AdminNotificationTargetType;
    targetValue?: string;
    userIds?: Array<string | mongoose.Types.ObjectId>;
    actionUrl?: string;
    sentBy: mongoose.Types.ObjectId | Record<string, unknown> | null;
    successCount: number;
    skippedCount: number;
    failureCount: number;
    status: "sent" | "failed" | "scheduled";
    createdAt: Date;
    sendAt?: Date;
};

export async function getHistory(req: Request, res: Response) {
    try {
        const { page, limit, skip } = getPaginationParams(req);
        const { q, status, targetType } = req.query as {
            q?: string;
            status?: "all" | "sent" | "failed" | "scheduled";
            targetType?: AdminNotificationTargetType;
        };
        const historyStatus = status ?? "all";
        const mergeWindow = skip + limit;
        const searchTerm = q?.trim();
        const searchRegex = searchTerm ? new RegExp(escapeRegExp(searchTerm), "i") : null;

        const logMatch: {
            targetType?: AdminNotificationTargetType;
            status?: "sent" | "failed";
            $or?: Array<
                | { title: { $regex: RegExp } }
                | { body: { $regex: RegExp } }
            >;
        } = {};

        const scheduledMatch: {
            targetType?: AdminNotificationTargetType;
            status: "pending";
            $or?: Array<
                | { title: { $regex: RegExp } }
                | { body: { $regex: RegExp } }
            >;
        } = {
            status: "pending",
        };

        if (targetType) {
            logMatch.targetType = targetType;
            scheduledMatch.targetType = targetType;
        }

        if (searchRegex) {
            logMatch.$or = [{ title: { $regex: searchRegex } }, { body: { $regex: searchRegex } }];
            scheduledMatch.$or = [{ title: { $regex: searchRegex } }, { body: { $regex: searchRegex } }];
        }

        if (historyStatus === "sent" || historyStatus === "failed") {
            logMatch.status = historyStatus;
        }

        const includeLogs = historyStatus === "all" || historyStatus === "sent" || historyStatus === "failed";
        const includeScheduled = historyStatus === "all" || historyStatus === "scheduled";

        const { logs, logsTotal, scheduled, scheduledTotal } = await getNotificationHistory(
            logMatch,
            scheduledMatch,
            { includeLogs, includeScheduled, mergeWindow }
        );

        const normalizedLogs: HistoryRecord[] = (logs as INotificationLog[]).map((log: INotificationLog) => ({
            id: log._id.toString(),
            title: log.title,
            body: log.body,
            type: log.type,
            targetType: log.targetType,
            targetValue: log.targetValue,
            userIds: log.userIds,
            actionUrl: log.actionUrl,
            sentBy: (log as { sentBy?: mongoose.Types.ObjectId | Record<string, unknown> }).sentBy ?? null,
            successCount: log.successCount,
            skippedCount: log.skippedCount ?? 0,
            failureCount: log.failureCount,
            status: log.status,
            createdAt: log.createdAt,
        }));

        const normalizedScheduled: HistoryRecord[] = (scheduled as IScheduledNotification[]).map((job: IScheduledNotification) => ({
            id: job._id.toString(),
            title: job.title,
            body: job.body,
            type: job.type,
            targetType: job.targetType,
            targetValue: job.targetValue,
            userIds: job.userIds,
            actionUrl: job.actionUrl,
            sentBy: (job as { sentBy?: mongoose.Types.ObjectId | Record<string, unknown> }).sentBy ?? null,
            successCount: 0,
            skippedCount: 0,
            failureCount: 0,
            status: "scheduled",
            createdAt: job.sendAt,
            sendAt: job.sendAt,
        }));

        const items = [...normalizedScheduled, ...normalizedLogs]
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
            .slice(skip, skip + limit);

        const total = logsTotal + scheduledTotal;

        return res.status(200).json(
            respond({
                success: true,
                data: {
                    items,
                    pagination: {
                        page,
                        limit,
                        total,
                        totalPages: Math.ceil(total / limit),
                    },
                },
            })
        );
    } catch (error) {
        return sendAdminError(req, res, error);
    }
}

export async function getRecipients(req: Request, res: Response) {
    try {
        const { q, limit = 8 } = req.query as { q?: string; limit?: number };
        const query = q?.trim();

        if (!query) {
            return sendSuccessResponse(res, { items: [] });
        }

        const items = await searchNotificationRecipients(query, typeof limit === 'number' ? limit : Number(limit) || 8);

        return sendSuccessResponse(res, { items });
    } catch (error) {
        return sendAdminError(req, res, error);
    }
}
