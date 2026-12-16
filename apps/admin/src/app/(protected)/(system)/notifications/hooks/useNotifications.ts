"use client";
import { ADMIN_NOTIFICATION_TARGET_TYPE } from "@esparex/contracts";
import { adminFetch } from "@/lib/api/adminClient";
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

    const handleSend = async (event: React.FormEvent) => {
        event.preventDefault();
        setSending(true);
        setError("");
        setSuccess("");

        try {
            if (targetType === ADMIN_NOTIFICATION_TARGET_TYPE.USERS && selectedUsers.length === 0) {
                throw new Error("Select at least one recipient");
            }

            await adminFetch(ADMIN_ROUTES.NOTIFICATIONS_SEND, {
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

            setSuccess(sendAt ? "Notification scheduled successfully." : "Notification sent successfully.");
            setTitle("");
            setBody("");
            setActionUrl("");
            setSendAt("");
            if (targetType === ADMIN_NOTIFICATION_TARGET_TYPE.TOPIC) setTargetValue(DEFAULT_TOPIC);
            if (targetType === ADMIN_NOTIFICATION_TARGET_TYPE.USERS) {
                setSelectedUsers([]);
                setRecipientQuery("");
            }
            void fetchHistory();
        } catch (err) {
            setError(mapErrorToMessage(err, "Failed to send notification"));
        } finally {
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
