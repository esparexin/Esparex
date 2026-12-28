"use client";
import { useRouter } from "next/navigation";
import { PUBLIC_BROWSE_PATH } from "@/lib/browseParameters";
import { useRef } from "react";
import { focusSheetTrigger } from "@/hooks/useVisualViewport";
import { Search, X, LogIn, Button, Input, zIndexStyle } from "@esparex/ui";
import { LocationOverlayHost } from "../location/LocationOverlayHost";
import { NotificationBellDropdown } from "@/components/user/NotificationBellDropdown";
import { HeaderSearchDropdown } from "./header/HeaderSearchDropdown";
import { HeaderTopBar } from "./header/HeaderTopBar";
import { cn } from "@/lib/utils";
import { type HeaderProps, useHeaderNavigation } from './useHeaderNavigation';
import { BottomNavChrome } from "../layout/BottomNavChrome";
import { renderHeaderToolbar } from './RenderHeaderToolbar';

export { type HeaderProps } from './useHeaderNavigation';
export function Header(props: HeaderProps) {
    const router = useRouter();
    const mobileSearch = useRef<HTMLInputElement>(null);
    const headerNavigationState = useHeaderNavigation(props);
    const {
        navigateTo, isLoggedIn, isAuthLoading, onShowLogin, isMounted,
        isHome, chromePolicy, browseParams, stickySearchLabel, notificationsData, notifUnreadCount,
        refetchNotifications, isMobile, showLocationSelector, locationDropdownRef, resolvedHeaderLocation,
        search, headerLocationQuery, searchApi, selectLocation, selectedIndex,
        openMobileLocationSelector, handleCloseLocationOverlay,
    } = headerNavigationState;

  const { searchQuery, setSearchQuery, mobileRef, dropdown } = search;
  const editing = search.active === "mobile";
  const topActions = isHome || chromePolicy.showContextActionBar;
  const notifications = isLoggedIn && (
      <NotificationBellDropdown notificationsData={notificationsData} unreadCount={notifUnreadCount} onRefresh={refetchNotifications} variant="mobile" />
  );

  return (
    <header
      data-mobile-search={editing || undefined}
      style={zIndexStyle("userHeader")}
      className={cn(chromePolicy.accountHeader && "hidden md:block", "fixed top-0 left-0 right-0 w-full bg-background border-b border-border shadow-sm transition-shadow duration-200 pt-[env(safe-area-inset-top)] md:pt-0")}
    >
      <div className="h-full md:h-auto md:mx-auto md:grid md:grid-cols-[minmax(0,1fr)_theme(spacing.11)] md:max-w-7xl md:items-center md:gap-2 md:px-3">
        {renderHeaderToolbar(headerNavigationState)}
        <div className={cn("flex h-full md:hidden flex-col overflow-clip", editing && "max-h-dvh [&>[data-collapsed]]:mt-0")}>
          <HeaderTopBar
            isHome={isHome} isMounted={isMounted}
            resolvedHeaderLocation={resolvedHeaderLocation}
            showLocation={chromePolicy.showMobileLocation}
            onNavigateHome={topActions ? undefined : () => navigateTo("home")}
            onOpenLocationSelector={openMobileLocationSelector}
          >
            {topActions && notifications}
            {chromePolicy.showContextActionBar && !isLoggedIn && !isAuthLoading && (
              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 rounded-xl text-foreground hover:bg-muted cursor-pointer"
                onClickCapture={focusSheetTrigger} onClick={onShowLogin}
                aria-label="Log in to Esparex"
              >
                <LogIn className="h-5 w-5" />
              </Button>
            )}
          </HeaderTopBar>
          {chromePolicy.showMobileSearch && (
            <div ref={mobileRef} className="flex min-h-0 flex-col">
              <div className="flex h-14 shrink-0 items-center gap-2.5 bg-background px-3 py-1">
                {chromePolicy.showStickySearch && !editing ? (
                  <button
                    type="button"
                    onClick={() => {
                      search.open("mobile");
                      setSearchQuery(browseParams.q || "");
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded-xl bg-muted px-3 h-11 text-left hover:bg-muted/80 transition-colors cursor-pointer border border-transparent"
                    aria-label={`Tap to search. Current search: ${stickySearchLabel}`}
                  >
                    <Search className="h-4 w-4 shrink-0 text-foreground-subtle" />
                    <span
                      className={cn(
                        "truncate text-body-lg md:text-body",
                        browseParams.q?.trim() ? "font-medium text-foreground" : "font-normal text-foreground-subtle"
                      )}
                    >
                      {stickySearchLabel}
                    </span>
                  </button>
                ) : (
                  <form className="flex-1 min-w-0 relative" onSubmit={(e) => {
                    mobileSearch.current?.blur();
                    e.preventDefault();
                    if (searchQuery.trim()) search.handleSearch();
                    else {
                      search.close();
                      router.push(PUBLIC_BROWSE_PATH);
                    }
                  }}>
                    <Input
                      ref={mobileSearch}
                      id="header-mobile-search"
                      autoFocus={chromePolicy.showStickySearch}
                      onFocus={() => search.open("mobile")}
                      enterKeyHint="search"
                      onKeyDown={(event) => {
                        if (event.key === "Escape" && !event.nativeEvent.isComposing) event.currentTarget.blur();
                      }}
                      className="w-full pl-11 h-11 bg-background border-foreground-secondary focus-visible:bg-background focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 transition-all rounded-xl text-body-lg md:text-body placeholder:text-foreground-subtle"
                      placeholder="Search model or part"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      aria-label="Search listings"
                    />
                    <button
                      type="submit"
                      className="absolute inset-y-0 left-0 grid size-11 place-items-center rounded-xl text-foreground-secondary focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label={searchQuery.trim() ? "Submit search" : "Browse all listings"}
                    >
                      <Search className="size-5" aria-hidden="true" />
                    </button>
                  </form>
                )}
                {editing ? (
                  <Button type="button" variant="ghost" size="icon" className="size-11" aria-label="Close search"
                    onClick={() => {
                      mobileSearch.current?.blur();
                      search.close();
                    }}>
                    <X className="size-5" aria-hidden="true" />
                  </Button>
                ) : !topActions && notifications}
              </div>
              {editing && <HeaderSearchDropdown mobile {...dropdown} />}
            </div>
          )}
        </div>
        {!chromePolicy.accountHeader && <BottomNavChrome isMobile={isMobile} />}
      </div>

      <LocationOverlayHost
        isMobile={isMobile} isOpen={showLocationSelector}
        onClose={handleCloseLocationOverlay}
        containerRef={locationDropdownRef}
        locationQuery={headerLocationQuery}
        desktopSearchApi={searchApi}
        selectedIndex={selectedIndex}
        handleSelect={selectLocation}
      />
    </header>
  );
}
