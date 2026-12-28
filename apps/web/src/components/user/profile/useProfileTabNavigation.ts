import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { PROFILE_TAB_PAGE_ROUTES, type ProfileTabValue } from "@/config/navigation";
import { ACCOUNT_MENU_HASH, subscribeToAccountHistory } from "@/lib/accountHistory";
import type { ProfileSettingsProps } from "../profileSettingsSidebarTypes";

type Destination = ProfileTabValue | "home";
type PendingTab = { value: Destination; traversal?: number };

export function useProfileTabNavigation(initialTab: string | undefined, navigateTo: ProfileSettingsProps["navigateTo"]) {
  const routeTab = (initialTab || "personal") as ProfileTabValue;
  const [activeTab, setActiveTab] = useState(routeTab);
  const dirty = useRef(false);
  const setIsPersonalTabDirty = useCallback((value: boolean) => { dirty.current = value; }, []);
  const [pending, setPending] = useState<PendingTab>();
  const position = useRef(0);

  const requestDiscard = (target: PendingTab) => {
    if (activeTab !== "personal" || !dirty.current || target.value === "personal") return false;
    setPending(target);
    return true;
  };

  const restore = useEffectEvent((event?: PopStateEvent) => {
    const value = window.location.hash === ACCOUNT_MENU_HASH ? "more" : routeTab;
    const index = window.history.state?.accountPosition;
    const next = Number.isSafeInteger(index) ? index : 0;
    const traversal = next - position.current;
    if (event && traversal && requestDiscard({ value, traversal })) {
      // Defer Next's route restoration until the user confirms the traversal.
      event.stopImmediatePropagation();
      // popstate fires after the URL changes. Keep the form mounted at its original entry.
      window.history.go(-traversal);
      return;
    }
    position.current = next;
    setActiveTab(value);
  });

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => restore(event);
    restore();
    return subscribeToAccountHistory(onPopState);
  }, [routeTab]);

  const selectTab = (value: Destination) => {
    if (value === "home") return navigateTo("home");
    if (value === "more" && activeTab === "more") return;
    const history = window.history;
    if (activeTab === "more") {
      // A fresh profile route starts at zero, with this menu one entry behind it.
      const accountPosition = value === "personal" && value !== routeTab ? -1 : position.current;
      history.replaceState({ accountFocus: value, accountPosition }, "", ACCOUNT_MENU_HASH);
    }
    // Only the menu and the current route share a document. Next owns all other transitions.
    if (value === "more" || (activeTab === "more" && value === routeTab)) {
      const url = value === "more" ? ACCOUNT_MENU_HASH : window.location.pathname + window.location.search;
      history.pushState({ accountPosition: ++position.current, accountFocus: activeTab }, "", url);
      setActiveTab(value);
    } else {
      const targetPage = PROFILE_TAB_PAGE_ROUTES[value];
      if (targetPage) navigateTo(targetPage);
    }
  };

  const handleTabChange = (value: Destination) => {
    if (!requestDiscard({ value })) selectTab(value);
  };

  const handleConfirmDiscard = () => {
    if (!pending) return;
    setIsPersonalTabDirty(false);
    setPending(undefined);
    if (pending.traversal) window.history.go(pending.traversal);
    else selectTab(pending.value);
  };

  return {
    activeTab, setIsPersonalTabDirty, handleTabChange, handleConfirmDiscard,
    showUnsavedModal: Boolean(pending),
    setShowUnsavedModal: (open: boolean) => { if (!open) setPending(undefined); },
  };
}
