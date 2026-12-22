import { Request, Response } from "express";
import mongoose from "mongoose";
import { AdminBroadcastEnvelopeSchema, NOTIFICATION_TYPE } from "@esparex/contracts";
import { formatAppDateTime } from "@esparex/shared";
import { NotificationIntent, NotificationDispatcher, createAdminNotificationTargetCursor } from "@esparex/core/domains/notifications";
import { createNotificationLog, createScheduledNotification } from "@esparex/core/domains/notifications";
import { sendAdminError, sendSuccessResponse } from '../../utils/adminBaseController';
import { logAdminAction } from "../../utils/adminLogger";
import { type IUser } from "@esparex/core";
import { type AdminNotificationTargetType } from './adminNotificationHistory';

export { getHistory, getRecipients } from './adminNotificationHistory';
const BATCH_SIZE = 500;

async function dispatchToAudience(params: {
    audienceId: string;
    title: string;
    body: string;
    targetType: AdminNotificationTargetType;
    targetValue?: string;
    userIds?: string[];
    actionUrl?: string;
    kind: string;
}) {
    const cursor = createAdminNotificationTargetCursor({
        targetType: params.targetType,
        targetValue: params.targetValue,
        userIds: params.userIds,
    });

    let successCount = 0;
    let skippedCount = 0;
    let failureCount = 0;
    let batch: NotificationIntent[] = [];

    for await (const user of cursor) {
        batch.push(
            NotificationIntent.fromAdminBroadcast({
                userId: user._id.toString(),
                broadcastId: params.audienceId,
                title: params.title,
                body: params.body,
                kind: params.kind,
                targetType: params.targetType,
                actionUrl: params.actionUrl,
            })
        );

        if (batch.length >= BATCH_SIZE) {
            const result = await NotificationDispatcher.bulkDispatch(batch);
            successCount += result.successCount;
            skippedCount += result.skippedCount;
            failureCount += result.failureCount;
            batch = [];
        }
    }

    if (batch.length > 0) {
        const result = await NotificationDispatcher.bulkDispatch(batch);
        successCount += result.successCount;
        skippedCount += result.skippedCount;
        failureCount += result.failureCount;
    }

    return { successCount, skippedCount, failureCount };
}

export async function sendNotification(req: Request, res: Response) {
    try {
        const currentUser = req.user as IUser;
        const { title, body, targetType, targetValue, userIds, actionUrl, sendAt } = req.body as {
            title: string;
            body: string;
            targetType: AdminNotificationTargetType;
            targetValue?: string;
            userIds?: string[];
            actionUrl?: string;
            sendAt?: string;
        };

        if (sendAt) {
            const scheduledAt = new Date(sendAt);
            if (Number.isNaN(scheduledAt.getTime())) {
                return sendAdminError(req, res, "Invalid scheduled time", 400);
            }
            if (scheduledAt <= new Date()) {
                return sendAdminError(req, res, "Scheduled time must be in the future", 400);
            }

            const scheduled = await createScheduledNotification({
                title,
                body,
                type: NOTIFICATION_TYPE.SYSTEM,
                targetType,
                targetValue,
                userIds: targetType === "users" ? userIds : undefined,
                actionUrl,
                sentBy: currentUser._id,
                sendAt: scheduledAt,
                status: "pending",
            });

            await logAdminAction({ req, action: "SCHEDULE_NOTIFICATION", targetType: "ScheduledNotification", targetId: scheduled._id.toString(), metadata: {
                title,
                targetType,
                targetValue,
                actionUrl,
                sendAt: scheduledAt.toISOString(),
            }});

            return sendSuccessResponse(res, scheduled, {
                schema: AdminBroadcastEnvelopeSchema,
                message: `Notification scheduled for ${formatAppDateTime(scheduledAt)}`,
            });
        }

        const audienceId = new mongoose.Types.ObjectId().toString();
        const { successCount, skippedCount, failureCount } = await dispatchToAudience({
            audienceId,
            title,
            body,
            targetType,
            targetValue,
            userIds,
            actionUrl,
            kind: "admin_broadcast",
        });

        const status = successCount > 0 || skippedCount > 0 ? "sent" : "failed";
        const log = await createNotificationLog({
            title,
            body,
            type: NOTIFICATION_TYPE.SYSTEM,
            targetType,
            targetValue,
            userIds: targetType === "users" ? userIds : undefined,
            actionUrl,
            sentBy: currentUser._id,
            successCount,
            skippedCount,
            failureCount,
            status,
        });

        await logAdminAction({ req, action: "SEND_NOTIFICATION", targetType: "Notification", targetId: log._id.toString(), metadata: {
            title,
            targetType,
            targetValue,
            successCount,
            skippedCount,
            failureCount,
            actionUrl,
        }});

        return sendSuccessResponse(res, log, {
            schema: AdminBroadcastEnvelopeSchema,
            message: failureCount > 0 ? "Check broadcast history for delivery failures"
                : successCount > 0 ? "Broadcast accepted for processing" : "No notification was sent",
        });
    } catch (error) {
        return sendAdminError(req, res, error);
    }
}
