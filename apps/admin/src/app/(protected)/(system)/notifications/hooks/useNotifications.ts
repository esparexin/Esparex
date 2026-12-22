"use client";
import { useRef } from "react";
import { AdminBroadcastEnvelopeSchema, ADMIN_NOTIFICATION_TARGET_TYPE } from "@esparex/contracts";
import { adminFetch, AdminApiError } from "@/lib/api/adminClient";
import { ADMIN_ROUTES } from "@/lib/api/routes";
import { mapErrorToMessage } from "@/lib/mapErrorToMessage";
import { useNotificationHistory, DEFAULT_TOPIC } from './useNotificationHistory';
import { useRecipientSearch } from './useRecipientSearch';

export { type NotificationRecipient } from './notificationRecipients';
export function useNotifications() {
    const notificationHistoryState = useNotificationHistory();
    const recipientSearchState = useRecipientSearch(notificationHistoryState);
    const {
        history, loading, sending, setSending, error, setError, success, setSuccess, pagination, title,
        setTitle, body, setBody, targetType, setTargetType, targetValue, setTargetValue, actionUrl,
        setActionUrl, sendAt, setSendAt, recipientQuery, setRecipientQuery, recipientResults,
        recipientSearchLoading, recipientSearchError, selectedUsers, setSelectedUsers, page,
        searchInput, setSearchInput, status, historyTargetType, replaceQueryState, fetchHistory,
    } = notificationHistoryState;
    const { addRecipient, removeRecipient } = recipientSearchState;

    const inFlight = useRef(false);
    const unconfirmed = "Broadcast unconfirmed. Check broadcast history before sending again.";

    const handleSend = async (event: React.FormEvent) => {
        event.preventDefault();
        if (inFlight.current) return;
        inFlight.current = true;
        setSending(true);
        setError("");
        setSuccess("");

        try {
            if (targetType === ADMIN_NOTIFICATION_TARGET_TYPE.USERS && selectedUsers.length === 0) {
                setError("Select at least one recipient");
                return;
            }

            const response = await adminFetch(ADMIN_ROUTES.NOTIFICATIONS_SEND, {
                retryNetworkError: false,
                silent: true,
                method: "POST",
                body: {
                    title,
                    body,
                    targetType,
                    targetValue: targetType === ADMIN_NOTIFICATION_TARGET_TYPE.TOPIC ? targetValue : undefined,
                    userIds: targetType === ADMIN_NOTIFICATION_TARGET_TYPE.USERS ? selectedUsers.map((user) => user.id) : undefined,
                    actionUrl: actionUrl.trim() || undefined,
                    sendAt: sendAt || undefined,
                },
            });

            void fetchHistory();
            const parsed = AdminBroadcastEnvelopeSchema.safeParse(response);
            if (!parsed.success || Boolean(sendAt) !== (parsed.data.data.status === "pending")) {
                setError(unconfirmed);
                return;
            }
            const result = parsed.data.data;
            if (result.status === "pending") {
                setSuccess("Notification scheduled successfully.");
            } else if (!result.successCount && result.failureCount) {
                setError(unconfirmed);
                return;
            } else if (!result.successCount) {
                setError(result.skippedCount
                    ? "All recipients were skipped. No notification was sent."
                    : "No notification was sent. Check broadcast history before retrying.");
                return;
            } else if (result.status === "failed" || result.failureCount || result.skippedCount) {
                setError(`Accepted: ${result.successCount}. Skipped: ${result.skippedCount}. Failed: ${result.failureCount}. Check broadcast history.`);
            } else {
                setSuccess("Broadcast accepted for processing.");
            }
            setTitle("");
            setBody("");
            setActionUrl("");
            setSendAt("");
            if (targetType === ADMIN_NOTIFICATION_TARGET_TYPE.TOPIC) setTargetValue(DEFAULT_TOPIC);
            if (targetType === ADMIN_NOTIFICATION_TARGET_TYPE.USERS) {
                setSelectedUsers([]);
                setRecipientQuery("");
            }
        } catch (err) {
            if (!(err instanceof AdminApiError) || err.status >= 500) {
                setError(unconfirmed);
                void fetchHistory();
            } else {
                setError(mapErrorToMessage(err, "Failed to send notification"));
            }
        } finally {
            inFlight.current = false;
            setSending(false);
        }
    };

    return {
        // Data
        history,
        loading,
        error,
        success,
        pagination,

        // Router state
        page,
        status,
        historyTargetType,
        searchInput,
        setSearchInput,
        replaceQueryState,

        // Composer
        sending,
        title, setTitle,
        body, setBody,
        targetType, setTargetType,
        targetValue, setTargetValue,
        actionUrl, setActionUrl,
        sendAt, setSendAt,
        handleSend,

        // Recipients
        recipientQuery, setRecipientQuery,
        recipientResults,
        recipientSearchLoading,
        recipientSearchError,
        selectedUsers,
        addRecipient,
        removeRecipient,
    };
}
