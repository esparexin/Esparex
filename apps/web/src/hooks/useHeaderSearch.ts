"use client";

import { useState, useRef, useCallback } from "react";
import { useDismissableLayer } from "@/hooks/useDismissableLayer";
import { useSearchHistory } from "@/hooks/useSearchHistory";

interface UseHeaderSearchProps {
  onSearch?: (query: string) => void;
  initialQuery?: string;
}

export function useHeaderSearch({ onSearch, initialQuery = "" }: UseHeaderSearchProps = {}) {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [previousQuery, setPreviousQuery] = useState(initialQuery);
  if (previousQuery !== initialQuery) {
    setPreviousQuery(initialQuery);
    setSearchQuery(initialQuery);
  }
  const [active, open] = useState<"desktop" | "mobile">();
  const close = useCallback(() => open(undefined), []);
  const desktopRef = useRef<HTMLDivElement>(null);
  const mobileRef = useRef<HTMLDivElement>(null);
  const { items: searchItems, isRecent, saveSearch, clearHistory } = useSearchHistory();

  useDismissableLayer({
    isOpen: Boolean(active),
    containerRef: active === "mobile" ? mobileRef : desktopRef,
    onDismiss: close,
  });

  const handleSearch = useCallback(
    (term?: string) => {
      const q = (term ?? searchQuery).trim();
      if (!q) return;

      saveSearch(q);
      onSearch?.(q);
      close();
    },
    [onSearch, searchQuery, saveSearch, close]
  );

  return {
    searchQuery, setSearchQuery, active, open, close, desktopRef, mobileRef, handleSearch,
    dropdown: { isRecent, searchItems, onSelectSearch: handleSearch, onClearHistory: clearHistory },
  };
}
