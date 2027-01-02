"use client";
import { scheduleSearch } from "@esparex/shared";
import { useState, useEffect, useCallback, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Shield, AlertTriangle, Ban, X } from "@esparex/ui";
import { showAdminPopup } from "@/lib/popup/popupEvents";
import { fetchAdminChats, adminMuteChat, adminExportChat, type AdminConvSummary, type AdminChatFilter } from "@/lib/api/adminChat";
import { buildAdminRouteWithMergedQuery, readPositiveIntParam, readStringParam } from "@/lib/adminUiRoutes";

export const FILTER_OPTIONS: { value: AdminChatFilter; label: string; icon?: ReactNode }[] = [
  { value: "all", label: "All Chats" },
  { value: "reported", label: "Reported", icon: <AlertTriangle size={14} /> },
  { value: "high_risk", label: "High Risk", icon: <Shield size={14} /> },
  { value: "blocked", label: "Blocked", icon: <Ban size={14} /> },
  { value: "closed", label: "Closed", icon: <X size={14} /> },
];

function normalizeFilter(value: string | null): AdminChatFilter {
  return FILTER_OPTIONS.some((option) => option.value === value)
    ? (value as AdminChatFilter)
    : "all";
}

export function useAdminChatViewModel() {

  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const filter = normalizeFilter(searchParams.get("filter"));
  const search = readStringParam(searchParams.get("q") ?? searchParams.get("search"));
  const page = readPositiveIntParam(searchParams.get("page"), 1);

  const [searchInput, setSearchInput] = useState(search);
  const [prevSearch, setPrevSearch] = useState(search);

  if (prevSearch !== search) {
    setPrevSearch(search);
    setSearchInput(search);
  }

  const [items, setItems] = useState<AdminConvSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [mutingChat, setMutingChat] = useState<AdminConvSummary | null>(null);
  const [muteReason, setMuteReason] = useState("");
  const [isMuting, setIsMuting] = useState(false);

  const replaceQueryState = useCallback(
    (updates: {
      filter?: AdminChatFilter | null;
      q?: string | null;
      search?: string | null;
      page?: number | null;
    }) => {
      const nextHref = buildAdminRouteWithMergedQuery(pathname, searchParams, updates);
      router.replace(nextHref);
    },
    [pathname, router, searchParams]
  );

  useEffect(() => {
    const trimmedInput = searchInput.trim();
    if (trimmedInput === search) return;

    return scheduleSearch(() => {
      replaceQueryState({ q: trimmedInput || null, search: null, page: null });
    }, 300);
  }, [replaceQueryState, search, searchInput]);

  useEffect(() => {
    const request = new AbortController();
    void (async () => {
      try {
        setIsLoading(true);
        setError("");
        const res = await fetchAdminChats({ filter, q: search, page, limit: 20 });
        if (request.signal.aborted) return;
        setItems(res.data ?? []);
        setTotal(res.total ?? 0);
      } catch (e) {
        if (!request.signal.aborted) setError(e instanceof Error ? e.message : "Failed to load chats");
      } finally {
        if (!request.signal.aborted) setIsLoading(false);
      }
    })();
    return () => request.abort();
  }, [filter, page, refreshKey, search]);

  const refresh = () => setRefreshKey((k) => k + 1);

  const handleMute = async (id: string, reason?: string) => {
    try {
      setIsMuting(true);
      await adminMuteChat(id, reason || undefined);
      showAdminPopup({ type: "success", title: "Success", message: "Conversation muted" });
      setMutingChat(null);
      setMuteReason("");
      refresh();
    } catch (e) {
      showAdminPopup({ type: "error", title: "Error", message: e instanceof Error ? e.message : "Failed to mute" });
    } finally {
      setIsMuting(false);
    }
  };

  const handleExport = async (id: string) => {
    try {
      const data = await adminExportChat(id);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `chat_${id}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      showAdminPopup({ type: "error", title: "Error", message: "Export failed" });
    }
  };

  const totalPages = Math.ceil(total / 20);

    return {
        router, filter, page, searchInput, setSearchInput, items, total, isLoading, error, mutingChat,
        setMutingChat, muteReason, setMuteReason, isMuting, replaceQueryState, refresh, handleMute,
        handleExport, totalPages,
    };
}
