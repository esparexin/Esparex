"use client";
import { scheduleSearch } from "@esparex/shared";
import { useEffect } from "react";
import { ADMIN_NOTIFICATION_TARGET_TYPE } from "@esparex/contracts";
import { adminFetch } from "@/lib/api/adminClient";
import { parseAdminResponse } from "@/lib/api/parseAdminResponse";
import { ADMIN_ROUTES } from "@/lib/api/routes";
import { mapErrorToMessage } from "@/lib/mapErrorToMessage";
import { useNotificationHistory } from './useNotificationHistory';
import { normalizeRecipient, type NotificationRecipient } from './notificationRecipients';

export function useRecipientSearch(notificationHistoryState: ReturnType<typeof useNotificationHistory>) {
    const {
        targetType, recipientQuery, setRecipientQuery, setRecipientResults, setRecipientSearchLoading,
        setRecipientSearchError, selectedUsers, setSelectedUsers,
    } = notificationHistoryState;

    // Recipient Search (Debounced)
    useEffect(() => {
        if (targetType !== ADMIN_NOTIFICATION_TARGET_TYPE.USERS) {
            void (async () => {
                setRecipientResults([]);
                setRecipientSearchLoading(false);
                setRecipientSearchError("");
            })();
            return;
        }

        const query = recipientQuery.trim();
        if (query.length < 2) {
            void (async () => {
                setRecipientResults([]);
                setRecipientSearchLoading(false);
                setRecipientSearchError("");
            })();
            return;
        }

        return scheduleSearch(async signal => {
            setRecipientSearchLoading(true);
            setRecipientSearchError("");
            try {
                const params = new URLSearchParams({ limit: "8", q: query });
                const response = await adminFetch<unknown>(`${ADMIN_ROUTES.NOTIFICATIONS_RECIPIENTS}?${params.toString()}`, { signal });
                if (signal.aborted) return;
                const parsed = parseAdminResponse<Record<string, unknown>>(response);
                const selectedIds = new Set(selectedUsers.map((user) => user.id));
                setRecipientResults(
                    parsed.items
                        .map(normalizeRecipient)
                        .filter((user): user is NotificationRecipient => Boolean(user))
                        .filter((user) => !selectedIds.has(user.id))
                );
            } catch (err) {
                if (signal.aborted) return;
                setRecipientResults([]);
                setRecipientSearchError(mapErrorToMessage(err, "Failed to search users"));
            } finally {
                if (!signal.aborted) setRecipientSearchLoading(false);
            }
        }, 250);
    }, [setRecipientResults, setRecipientSearchError, setRecipientSearchLoading, recipientQuery, selectedUsers, targetType]);

    // ── Handlers ─────────────────────────────────────────────────────────────

    const addRecipient = (user: NotificationRecipient) => {
        setSelectedUsers((prev) => (prev.some((item) => item.id === user.id) ? prev : [...prev, user]));
        setRecipientQuery("");
        setRecipientResults([]);
    };

    const removeRecipient = (id: string) => {
        setSelectedUsers((prev) => prev.filter((user) => user.id !== id));
    };

    return { addRecipient, removeRecipient };
}
