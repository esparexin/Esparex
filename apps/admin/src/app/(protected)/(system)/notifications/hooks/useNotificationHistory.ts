"use client";
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { ADMIN_NOTIFICATION_TOPIC_OPTIONS } from "@esparex/contracts";
import { adminFetch } from "@/lib/api/adminClient";
import { parseAdminResponse } from "@/lib/api/parseAdminResponse";
import { ADMIN_ROUTES } from "@/lib/api/routes";
import { normalizeSearchParamValue, parsePositiveIntParam } from "@/lib/urlSearchParams";
import { useAdminQuerySync } from "@/hooks/useAdminQuerySync";
import type { NotificationLog } from "@/types/notification";
import { type NotificationRecipient } from './notificationRecipients';

const HISTORY_STATUS_VALUES = new Set(["all", "sent", "failed", "scheduled"]);

const HISTORY_TARGET_VALUES = new Set(["all", "topic", "users"]);

const HISTORY_LIMIT = 10;

export const DEFAULT_TOPIC = ADMIN_NOTIFICATION_TOPIC_OPTIONS[0]?.value ?? "";

export function useNotificationHistory() {

    const searchParams = useSearchParams();

    // History & Global State
    const [history, setHistory] = useState<NotificationLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [pagination, setPagination] = useState({
        total: 0,
        totalPages: 1,
        limit: HISTORY_LIMIT,
    });

    // Composer State
    const [title, setTitle] = useState("");
    const [body, setBody] = useState("");
    const [targetType, setTargetType] = useState<"all" | "topic" | "users">("all");
    const [targetValue, setTargetValue] = useState(DEFAULT_TOPIC);
    const [actionUrl, setActionUrl] = useState("");
    const [sendAt, setSendAt] = useState("");

    // Recipient Search State
    const [recipientQuery, setRecipientQuery] = useState("");
    const [recipientResults, setRecipientResults] = useState<NotificationRecipient[]>([]);
    const [recipientSearchLoading, setRecipientSearchLoading] = useState(false);
    const [recipientSearchError, setRecipientSearchError] = useState("");
    const [selectedUsers, setSelectedUsers] = useState<NotificationRecipient[]>([]);

    // History Filters state (local input before sync)
    const page = parsePositiveIntParam(searchParams.get("page"), 1);
    const q = normalizeSearchParamValue(searchParams.get("q"));
    const [searchInput, setSearchInput] = useState(q);

    const status = HISTORY_STATUS_VALUES.has(searchParams.get("status") ?? "")
        ? (searchParams.get("status") as "all" | "sent" | "failed" | "scheduled")
        : "all";
    const historyTargetType = HISTORY_TARGET_VALUES.has(searchParams.get("targetType") ?? "")
        ? (searchParams.get("targetType") as "all" | "topic" | "users")
        : "any";

    const { replaceQueryState } = useAdminQuerySync({ searchInput, initialSearch: q, initialPage: page });

    const historyRoute = useMemo(() => {
        const params = new URLSearchParams();
        params.set("page", String(page));
        params.set("limit", String(HISTORY_LIMIT));
        if (q) params.set("q", q);
        if (status !== "all") params.set("status", status);
        if (historyTargetType !== "any") params.set("targetType", historyTargetType);
        const queryStr = params.toString();
        return `${ADMIN_ROUTES.NOTIFICATIONS_HISTORY}${queryStr ? `?${queryStr}` : ""}`;
    }, [historyTargetType, page, q, status]);

    const current = useRef<AbortController | null>(null);
    const fetchHistory = useCallback(async () => {
        current.current?.abort();
        const request = new AbortController();
        current.current = request;
        setLoading(true);
        try {
            const response = await adminFetch<unknown>(historyRoute, { signal: request.signal });
            if (request.signal.aborted) return;
            const parsed = parseAdminResponse<NotificationLog>(response);
            setHistory(parsed.items);
            setPagination({
                total: parsed.pagination?.total ?? 0,
                totalPages: parsed.pagination?.totalPages ?? 1,
                limit: parsed.pagination?.limit ?? HISTORY_LIMIT,
            });
        } catch {
            // Error intentionally swallowed; component relies on prior state
        } finally {
            if (!request.signal.aborted) setLoading(false);
        }
    }, [historyRoute]);

    // ── Effects ────────────────────────────────────────────────────────────────

    // Sync input search with URL (Debounced)
    useEffect(() => {
        void (async () => { setSearchInput(q); })();
    }, [q]);

    // Fetch history on route change
    useEffect(() => {
        let active = true;
        queueMicrotask(() => { if (active) void fetchHistory(); });
        return () => {
            active = false;
            current.current?.abort();
        };
    }, [historyRoute, fetchHistory]);

    // Page existence validation
    useEffect(() => {
        if (!loading && page > pagination.totalPages && pagination.totalPages > 0) {
            replaceQueryState({ page: pagination.totalPages > 1 ? pagination.totalPages : null });
        }
    }, [loading, page, pagination.totalPages, replaceQueryState]);

    return {
        history, loading, sending, setSending, error, setError, success, setSuccess, pagination, title,
        setTitle, body, setBody, targetType, setTargetType, targetValue, setTargetValue, actionUrl,
        setActionUrl, sendAt, setSendAt, recipientQuery, setRecipientQuery, recipientResults,
        setRecipientResults, recipientSearchLoading, setRecipientSearchLoading, recipientSearchError,
        setRecipientSearchError, selectedUsers, setSelectedUsers, page, searchInput, setSearchInput,
        status, historyTargetType, replaceQueryState, fetchHistory,
    };
}
