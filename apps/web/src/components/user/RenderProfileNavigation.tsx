"use client";
import type { ListingStatsResponse } from "@/lib/api/user/listings";
import { AccountSidebar } from "./profile/AccountSidebar";
import { ProfileTabContentRouter } from "./profile/ProfileTabContentRouter";
import { useProfileSidebar } from './UseProfileSidebar';

export function renderProfileNavigation(profileSidebarState: NonNullable<ReturnType<typeof useProfileSidebar>>) {
    const {
        navigateTo, user, onUpdateUser, onLogout, initialListingSubTab, initialMessagesView,
        initialConversationId, initialConversation, activeTab, isViewingActiveChat,
        setIsPersonalTabDirty, handleTabChange, visibleProfileTabItems, normalizedBusinessStatus,
        adCounts, plansState, businessState, smartAlertsState, deleteAccountState, renderTabBadge,
        businessStatusBanner,
    } = profileSidebarState;
    return (
        <div className={`w-full max-w-7xl mx-auto ${isViewingActiveChat || activeTab === "more" ? "p-0" : "px-4 sm:px-6 lg:px-8 pt-3.5"} ${isViewingActiveChat ? "h-full flex flex-col" : ""} md:py-6 md:h-auto`}>
          {/* LAYOUT CONTAINER */}
          <div className="flex flex-col md:grid md:grid-cols-[240px_minmax(0,1fr)] md:gap-6 flex-1 min-h-0">
            {/* LEFT SIDEBAR (Desktop Only) */}
            <AccountSidebar
              items={visibleProfileTabItems}
              activeTab={activeTab}
              onTabChange={handleTabChange}
              renderTabBadge={renderTabBadge}
              onLogout={() => { void onLogout(); }}
              user={user}
            />

            {/* MAIN CONTENT AREA */}
            <section className="min-w-0 min-h-0 bg-transparent flex-1 flex flex-col h-full max-w-4xl">
              {businessStatusBanner}
              <ProfileTabContentRouter
                activeTab={activeTab}
                user={user}
                onTabChange={handleTabChange}
                onLogout={onLogout}
                renderTabBadge={renderTabBadge}
                onUpdateUser={onUpdateUser}
                setIsPersonalTabDirty={setIsPersonalTabDirty}
                adCounts={adCounts as ListingStatsResponse}
                navigateTo={navigateTo}
                normalizedBusinessStatus={normalizedBusinessStatus}
                initialListingSubTab={initialListingSubTab}
                initialConversationId={initialConversationId}
                initialMessagesView={initialMessagesView}
                initialConversation={initialConversation}
                plansState={plansState}
                businessState={businessState}
                setShowDeleteDialog={deleteAccountState.setShowDeleteDialog}
                smartAlertsState={smartAlertsState}
              />
            </section>
          </div>
        </div>
    );
}
