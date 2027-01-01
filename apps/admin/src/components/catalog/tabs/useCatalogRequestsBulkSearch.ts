"use client";

import { scheduleSearch } from "@esparex/shared";
import { useState, useEffect } from "react";
import { getBrands } from "@/lib/api/brands";
import { getModels } from "@/lib/api/models";
import { parseAdminResponse } from "@/lib/api/parseAdminResponse";
import { showAdminPopup } from "@/lib/popup/popupEvents";

interface UseCatalogRequestsBulkSearchParams {
  requestType: "brand" | "model";
}

export function useCatalogRequestsBulkSearch({ requestType }: UseCatalogRequestsBulkSearchParams) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Array<{ id: string; name: string }>>([]);
  const [searching, setSearching] = useState(false);
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);

  useEffect(() => {
    return scheduleSearch(async signal => {
      if (searchQuery.length < 2) {
        setSearching(false);
        setSearchResults([]);
        return;
      }
      setSearching(true);
      try {
        const lookup = requestType === "brand" ? getBrands : getModels;
        const res = await lookup({ search: searchQuery });
        if (signal.aborted) return;
        const parsed = parseAdminResponse<{ id: string; name: string }>(res);
        setSearchResults(parsed.items.map(({ id, name }) => ({ id, name })));
      } catch (e) {
        if (signal.aborted) return;
        showAdminPopup({
          type: "error",
          title: "Search Failed",
          message: e instanceof Error ? e.message : "Unable to complete catalog search.",
        });
      } finally {
        if (!signal.aborted) setSearching(false);
      }
    });
  }, [searchQuery, requestType]);

  const resetSearch = () => {
    setSearchQuery("");
    setSearchResults([]);
    setSelectedTargetId(null);
  };

  return {
    searchQuery,
    setSearchQuery,
    searchResults,
    searching,
    selectedTargetId,
    setSelectedTargetId,
    resetSearch,
  };
}
