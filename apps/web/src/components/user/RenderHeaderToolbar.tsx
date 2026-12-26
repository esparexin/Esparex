"use client";
import Image from "next/image";
import { Search, Input } from "@esparex/ui";
import { HeaderLocation } from "../layout/HeaderLocation";
import { HeaderSearchDropdown } from "./header/HeaderSearchDropdown";
import { HeaderActions } from "./header/HeaderActions";
import { useHeaderNavigation } from './useHeaderNavigation';

export function renderHeaderToolbar(headerNavigationState: NonNullable<ReturnType<typeof useHeaderNavigation>>) {
    const {
        navigateTo, isLoggedIn, isAuthLoading, onLogout, user, onShowLogin, isMounted,
        notificationsData, notifUnreadCount, refetchNotifications, showLocationSelector,
        setShowLocationSelector, locationDropdownRef, searchQuery, setSearchQuery, showSearchDropdown,
        setShowSearchDropdown, searchRef, handleSearch, handleSearchFocus, searchItems, isRecent,
        clearSearchHistory, headerLocationQuery, setHeaderLocationQuery, selectedIndex, onOptionKey, searchApi,
    } = headerNavigationState;
    return (
        <div className="hidden md:flex flex-1 min-w-0 h-16 items-center gap-2 lg:gap-4">
          <button id="header-home" onClick={() => navigateTo("home")} className="flex shrink-0 items-center hover:opacity-80 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg py-1 cursor-pointer">
            <Image src="/icons/logo.png" alt="Esparex" width={495} height={112} unoptimized loading="eager" className="h-5 lg:h-6 w-auto" />
          </button>

          <div className="relative" ref={locationDropdownRef}>
            <HeaderLocation
              isSearching={searchApi.isSearching}
              isOpen={showLocationSelector}
              onOpenChange={(open) => {
                if (open) setShowSearchDropdown(false);
                if (!open) setHeaderLocationQuery("");
                setShowLocationSelector(open);
              }}
              activeOption={showLocationSelector && !searchApi.isSearching && searchApi.locations[selectedIndex]
                ? `location-option-${selectedIndex}` : undefined}
              onOptionKey={onOptionKey}
              query={headerLocationQuery}
              onQueryChange={setHeaderLocationQuery}
            />
          </div>

          {/* Global Search Bar */}
          <div className="flex-1 min-w-0 max-w-xl relative" ref={searchRef}>
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors z-10" />
              <Input
                id="header-desktop-search"
                aria-label="Search for mobiles, parts, services"
                className="pl-11 h-11 w-full bg-background border border-border focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/10 transition-all rounded-xl shadow-sm text-body-lg md:text-body"
                placeholder="Search listings"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => { handleSearchFocus(); setShowLocationSelector(false); }}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              />
            </div>
            <HeaderSearchDropdown
              isOpen={showSearchDropdown}
              isRecent={isRecent}
              searchItems={searchItems}
              onSelectSearch={handleSearch}
              onClearHistory={clearSearchHistory}
            />
          </div>

          <HeaderActions
            isMounted={isMounted}
            isAuthLoading={isAuthLoading}
            isLoggedIn={isLoggedIn}
            user={user}
            onLogout={onLogout}
            onShowLogin={onShowLogin}
            navigateTo={(page) => navigateTo(page)}
            notificationsData={notificationsData}
            unreadCount={notifUnreadCount}
            onRefreshNotifications={refetchNotifications}
          />
        </div>
    );
}
