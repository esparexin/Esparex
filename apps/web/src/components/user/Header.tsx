"use client";
import { useRef } from "react";
import { focusSheetTrigger } from "@/hooks/useVisualViewport";
import { Search, LogIn, Button, Input, zIndexStyle } from "@esparex/ui";
import { LocationOverlayHost } from "../location/LocationOverlayHost";
import { NotificationBellDropdown } from "@/components/user/NotificationBellDropdown";
import { HeaderTopBar } from "./header/HeaderTopBar";
import { cn } from "@/lib/utils";
import { type HeaderProps, useHeaderNavigation } from './useHeaderNavigation';
import { BottomNavChrome } from "../layout/BottomNavChrome";
import { renderHeaderToolbar } from './RenderHeaderToolbar';

export { type HeaderProps } from './useHeaderNavigation';
export function Header(props: HeaderProps) {
    const mobileSearch = useRef<HTMLInputElement>(null);
    const headerNavigationState = useHeaderNavigation(props);
    const {
        navigateTo, isLoggedIn, isAuthLoading, onShowLogin, isMounted, setIsMobileDrawerOpen,
        chromePolicy, browseParams, stickySearchLabel, notificationsData, notifUnreadCount,
        refetchNotifications, isMobile, showLocationSelector, locationDropdownRef, resolvedHeaderLocation,
        searchQuery, setSearchQuery, handleSearchSubmit, isMobileSearchEditing,
        setIsMobileSearchEditing, headerLocationQuery, searchApi, selectLocation, selectedIndex,
        openMobileLocationSelector, handleCloseLocationOverlay,
    } = headerNavigationState;

  return (
    <header
      style={zIndexStyle("userHeader")}
      className="fixed top-0 left-0 right-0 w-full bg-background border-b border-border shadow-sm transition-shadow duration-200 pt-[env(safe-area-inset-top)] md:pt-0"
    >
      {/* ── DESKTOP HEADER INNER (MD+) ───────────────────────────────────────────────────────────── */}
      <div className="md:mx-auto md:grid md:grid-cols-[minmax(0,1fr)_theme(spacing.11)] md:max-w-7xl md:items-center md:gap-2 md:px-3">
        {renderHeaderToolbar(headerNavigationState)}
        <div className="flex md:hidden flex-col">
          <HeaderTopBar
            isMounted={isMounted}
            resolvedHeaderLocation={resolvedHeaderLocation}
            showLocation={chromePolicy.showMobileLocation}
            onNavigateHome={() => navigateTo("home")}
            onOpenLocationSelector={openMobileLocationSelector}
            onOpenMobileDrawer={() => setIsMobileDrawerOpen(true)}
          />
          {chromePolicy.showMobileSearch && (
            <div className="flex items-center px-3 py-1 bg-background h-14 min-h-[56px] gap-2.5">
              {chromePolicy.showStickySearch && !isMobileSearchEditing ? (
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileSearchEditing(true);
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
                  handleSearchSubmit(e);
                  setIsMobileSearchEditing(false);
                }}>
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-subtle pointer-events-none" />
                  <Input
                    ref={mobileSearch}
                    id="header-mobile-search"
                    autoFocus={isMobileSearchEditing}
                    enterKeyHint="search"
                    onKeyDown={(event) => {
                      if (event.key === "Escape" && !event.nativeEvent.isComposing) event.currentTarget.blur();
                    }}
                    className="w-full pl-9 h-11 bg-muted border-transparent focus-visible:bg-background focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 transition-all rounded-xl text-body-lg md:text-body placeholder:text-foreground-subtle"
                    placeholder="Search devices, parts, services"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onBlur={() => { if (!searchQuery.trim() && chromePolicy.showStickySearch) setIsMobileSearchEditing(false); }}
                    aria-label="Search listings"
                  />
                </form>
              )}
              <div className="flex items-center gap-1">
                {!isLoggedIn && !isAuthLoading && (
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
                {isLoggedIn && (
                  <NotificationBellDropdown notificationsData={notificationsData} unreadCount={notifUnreadCount} onRefresh={refetchNotifications} variant="mobile" />
                )}
              </div>
            </div>
          )}
        </div>

        {/* The second desktop track reserves the optional More trigger during session restore. */}
        <BottomNavChrome />
      </div>

      <LocationOverlayHost
        isMobile={isMobile}
        isOpen={showLocationSelector}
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
