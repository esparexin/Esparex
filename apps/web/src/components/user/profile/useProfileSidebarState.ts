"use client";

import { useProfileTabNavigation } from "./useProfileTabNavigation";
import { responseReference } from "@esparex/contracts";
import { asOptionalString } from "@esparex/shared";
import { useParams, usePathname } from "next/navigation";
import { PROFILE_TAB_ITEMS } from "@/config/navigation";
import type { ProfileSettingsProps } from "../profileSettingsSidebarTypes";
import { useMyListingsStatsQuery } from "@/hooks/queries/useListingsQuery";
import { useDynamicPlans } from "@/hooks/useDynamicPlans";
import { useBusiness } from "@/hooks/useBusiness";
import { useSmartAlerts } from "@/hooks/useSmartAlerts";
import { useChatUnreadCount } from "@/hooks/useChatUnreadCount";
import { isApprovedBusiness } from "@/guards/businessGuards";
import { normalizeBusinessStatus } from "@/lib/status/statusNormalization";
import { useProfileSettings } from "@/hooks/useProfileSettings";

type UseProfileSidebarStateProps = Pick<ProfileSettingsProps, "user" | "initialTab" | "initialConversationId" | "onLogout" | "navigateTo">;

export function useProfileSidebarState({
  user,
  initialTab,
  initialConversationId,
  onLogout,
  navigateTo,
}: UseProfileSidebarStateProps) {
  const params = useParams();
  const pathname = usePathname();
  const navigation = useProfileTabNavigation(initialTab, navigateTo);
  const { activeTab } = navigation;

  const activeConversationId = (params?.conversationId as string) || initialConversationId;
  const isViewingActiveChat = Boolean(
    activeTab === "messages" &&
      (activeConversationId || (pathname?.startsWith("/account/messages/") && pathname !== "/account/messages"))
  );

  const isBusinessLive = Boolean(user && isApprovedBusiness(user));
  const normalizedBusinessStatus = normalizeBusinessStatus(user?.businessStatus);

  const { data: adCounts = {} } = useMyListingsStatsQuery({ enabled: activeTab === "mylistings" && !!user });

  const { dynamicPlans, isError: plansError } = useDynamicPlans(activeTab, user);
  const needsReason = activeTab === "personal" && user?.businessStatus === "rejected";
  const business = useBusiness(user, undefined, {
    enabled: activeTab === "business" || needsReason,
    includeStats: activeTab === "business",
    silent: needsReason,
  });
  const { businessData, isLoading, error } = business;
  const owner = responseReference.safeParse(businessData?.sellerId).data;
  const ownerId = typeof owner === "string" ? owner : owner?.id;
  const owned = user && ownerId === user.id && (!user.businessId || user.businessId === businessData?.id);
  const businessState = businessData?.status === "rejected" && (!owned || error)
    ? { ...business, businessData: null } : business;
  const rejectionReason = needsReason && !isLoading && businessState.businessData?.status === "rejected"
    ? asOptionalString(businessState.businessData.rejectionReason) : undefined;
  const smartAlertsState = useSmartAlerts(activeTab === "smartalerts");
  const chatUnreadCount = useChatUnreadCount(user?.id ?? null, !!user);

  const {
    showDeleteDialog,
    setShowDeleteDialog,
    deleteConfirmText,
    setDeleteConfirmText,
    deleteReason,
    setDeleteReason,
    deleteFeedback,
    setDeleteFeedback,
    deleteAccountErrors,
    deleteAccountGlobalError,
    isDeleting,
    handleDeleteAccount,
  } = useProfileSettings({ user, onLogout });

  const visibleProfileTabItems = PROFILE_TAB_ITEMS.filter((item) => {
    if (!user) return false;
    const normalizedRole = (user.role || "user").toLowerCase();
    const allowedRoles = ["user", "business", "admin", "superadmin", "moderator", "editor", "viewer", "user_manager", "finance_manager", "content_moderator", "custom"];
    if (!allowedRoles.includes(normalizedRole)) return false;
    return item.businessOnly && item.value !== "business" ? isBusinessLive : true;
  });

  return {
    ...navigation,
    isViewingActiveChat,
    visibleProfileTabItems,
    isBusinessLive,
    normalizedBusinessStatus,
    adCounts,
    chatUnreadCount,
    plansState: { dynamicPlans, isError: plansError },
    businessState, rejectionReason,
    smartAlertsState,
    deleteAccountState: { showDeleteDialog, setShowDeleteDialog, deleteConfirmText, setDeleteConfirmText, deleteReason, setDeleteReason, deleteFeedback, setDeleteFeedback, deleteAccountErrors, deleteAccountGlobalError, isDeleting, handleDeleteAccount },
  };
}
