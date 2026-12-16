"use client";
import { Button, UnsavedChangesDialog } from "@esparex/ui";
import { DeleteAccountDialog } from "./profile/dialogs/DeleteAccountDialog";
import { AccountHeader } from "./AccountHeader";
import { AccountTabBar } from "./profile/AccountTabBar";
import { useProfileSidebar } from './UseProfileSidebar';
import { renderProfileNavigation } from './RenderProfileNavigation';
import { type ProfileSettingsProps } from './profileSettingsSidebarTypes';

export function ProfileSettingsSidebar(props: ProfileSettingsProps) {
    const profileSidebarState = useProfileSidebar(props);
    const {
        navigateTo, user, activeTab, isViewingActiveChat, showUnsavedModal, setShowUnsavedModal,
        handleTabChange, handleConfirmDiscard, chatUnreadCount, deleteAccountState,
    } = profileSidebarState;

  return (
    <div className={`bg-background ${isViewingActiveChat ? "pb-0 overflow-hidden h-[calc(100dvh-6.25rem)]" : "pb-[calc(5.5rem+env(safe-area-inset-bottom))]"} md:pb-0 md:h-auto md:overflow-visible`}>
      {/* UNIFIED RESPONSIVE ACCOUNT HEADER (Single Instance) */}
      {!isViewingActiveChat && (
        <AccountHeader
          activeTab={activeTab}
          onBackToMenu={() => navigateTo("home")}
          rightElement={
            activeTab === "mylistings" ? (
              <Button
                size="sm"
                variant="primary"
                onClick={() => navigateTo("post-ad")}
                className="text-caption h-8 px-3 font-semibold rounded-lg shadow-sm"
              >
                + Post Ad
              </Button>
            ) : activeTab === "plans" ? (
              <div className="text-tiny font-medium text-muted-foreground bg-muted/60 border border-border/80 px-2.5 py-1 rounded-full shrink-0">
                Current: <span className="font-bold text-foreground">{user?.plan || "Free"}</span>
              </div>
            ) : undefined
          }
        />
      )}

      {renderProfileNavigation(profileSidebarState)}

      {!isViewingActiveChat && (
        <AccountTabBar
          activeTab={activeTab}
          onTabChange={handleTabChange}
          unreadCount={chatUnreadCount}
        />
      )}

      {/* Extracted Dialogs */}
      <DeleteAccountDialog
        open={deleteAccountState.showDeleteDialog}
        onOpenChange={deleteAccountState.setShowDeleteDialog}
        deleteConfirmText={deleteAccountState.deleteConfirmText}
        setDeleteConfirmText={deleteAccountState.setDeleteConfirmText}
        deleteReason={deleteAccountState.deleteReason}
        setDeleteReason={deleteAccountState.setDeleteReason}
        deleteFeedback={deleteAccountState.deleteFeedback}
        setDeleteFeedback={deleteAccountState.setDeleteFeedback}
        onDelete={deleteAccountState.handleDeleteAccount}
        isDeleting={deleteAccountState.isDeleting}
        deleteAccountErrors={deleteAccountState.deleteAccountErrors}
        deleteAccountGlobalError={deleteAccountState.deleteAccountGlobalError}
      />

      {/* Unsaved Profile Changes Modal */}
      <UnsavedChangesDialog
        open={showUnsavedModal}
        onOpenChange={setShowUnsavedModal}
        onConfirm={handleConfirmDiscard}
        description="You have unsaved profile changes. If you leave now, your changes will be lost."
      />
    </div>
  );
}
