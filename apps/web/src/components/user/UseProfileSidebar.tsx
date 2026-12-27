"use client";
import { chatBadge } from "@/hooks/useChatUnreadCount";
import { BusinessStatusBanner } from "@/components/business/BusinessStatusBanner";
import type { ProfileTabValue } from "@/config/navigation";
import { useProfileSidebarState } from "./profile/useProfileSidebarState";
import { type ProfileSettingsProps } from './profileSettingsSidebarTypes';

export function useProfileSidebar({
  navigateTo,
  user,
  onUpdateUser,
  onLogout,
  initialTab,
  initialListingSubTab = "ads",
  initialMessagesView = "active",
  initialConversationId,
  initialConversation,
}: ProfileSettingsProps) {

  const {
    activeTab,
    isViewingActiveChat,
    setIsPersonalTabDirty,
    showUnsavedModal,
    setShowUnsavedModal,
    handleTabChange,
    handleConfirmDiscard,
    visibleProfileTabItems,
    isBusinessLive,
    normalizedBusinessStatus,
    adCounts,
    chatUnreadCount,
    plansState,
    businessState,
    rejectionReason,
    smartAlertsState,
    deleteAccountState,
  } = useProfileSidebarState({
    user,
    initialTab,
    initialConversationId,
    onLogout,
    navigateTo,
  });

  const renderTabBadge = (value: ProfileTabValue) => {
    if (value !== "messages" || chatUnreadCount <= 0) return null;
    return (
      <span className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-tiny font-bold text-primary-foreground">
        {chatBadge(chatUnreadCount)}
      </span>
    );
  };

  const isBannerContextual = activeTab === "personal";
  const businessStatusBanner = isBannerContextual && user?.businessStatus && !isBusinessLive ? (
    <BusinessStatusBanner
      status={user.businessStatus}
      rejectionReason={rejectionReason}
      onAction={() => handleTabChange("business")}
    />
  ) : null;

    return {
        navigateTo, user, onUpdateUser, onLogout, initialListingSubTab, initialMessagesView,
        initialConversationId, initialConversation, activeTab, isViewingActiveChat,
        setIsPersonalTabDirty, showUnsavedModal, setShowUnsavedModal, handleTabChange,
        handleConfirmDiscard, visibleProfileTabItems, normalizedBusinessStatus, adCounts,
        chatUnreadCount, plansState, businessState, smartAlertsState, deleteAccountState,
        renderTabBadge, businessStatusBanner,
    };
}
