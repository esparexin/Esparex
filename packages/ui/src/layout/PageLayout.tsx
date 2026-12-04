import * as React from "react";
import { zIndexStyle } from "../tokens/zIndex";
import { cn } from "../utils";

export type PageLayoutVariant = "default" | "dashboard" | "listing" | "auth" | "fullscreen" | "admin";

export interface PageLayoutProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: PageLayoutVariant;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  mainId?: string;
  sidebar?: React.ReactNode;
  bottomNavigation?: React.ReactNode;
  breadcrumbs?: React.ReactNode;
  children: React.ReactNode;
  hasCompactHeader?: boolean;
}

export const PageLayout = React.forwardRef<HTMLDivElement, PageLayoutProps>(
  (
    {
      className,
      variant = "default",
      header,
      footer,
      mainId,
      sidebar,
      bottomNavigation,
      breadcrumbs,
      children,
      hasCompactHeader = false,
      ...props
    },
    ref
  ) => {
    const isFullscreen = variant === "fullscreen";
    const isAdmin = variant === "admin";
    const mainProps = { id: mainId, tabIndex: mainId ? -1 : undefined };

    if (isFullscreen) {
      return (
        <div ref={ref} className={cn("flex h-dvh flex-col overflow-hidden bg-background", className)} {...props}>
          {header}
          <main {...mainProps} className="flex-1 min-h-0 overflow-y-auto focus:outline-none">
            {children}
          </main>
          {footer}
          {bottomNavigation}
        </div>
      );
    }

    const fixedHeader = Boolean(header) && !isAdmin;
    const mobileNavigation = !isAdmin && bottomNavigation;
    return (
      <div ref={ref} className={cn("flex flex-col bg-background", isAdmin ? "h-dvh overflow-hidden" : "min-h-screen", className)} {...props}>
        {fixedHeader && mainId && (
          <a
            href={`#${mainId}`}
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-[max(1rem,env(safe-area-inset-top))] focus:rounded-lg focus:bg-card focus:px-4 focus:py-3 focus:text-body focus:font-semibold focus:text-foreground focus:ring-2 focus:ring-ring"
            style={zIndexStyle("userHeaderPopover")}
          >
            Skip to main content
          </a>
        )}
        {header}
        <div
          className={cn(
            "flex flex-1",
            isAdmin && "min-h-0 overflow-hidden",
            fixedHeader && "pt-[var(--page-header-offset)] md:[--page-header-offset:4rem]",
            fixedHeader && (hasCompactHeader
              ? "[--page-header-offset:calc(3rem+env(safe-area-inset-top,0px))]"
              : "[--page-header-offset:calc(6.5rem+env(safe-area-inset-top,0px))]")
          )}
        >
          {Boolean(sidebar) && (
            <aside className={cn("shrink-0", isAdmin ? "h-full" : "hidden w-64 border-r border-border md:block")}>
              {sidebar}
            </aside>
          )}
          <main
            {...mainProps}
            className={cn(
              "flex min-w-0 flex-1 flex-col focus:outline-none",
              isAdmin ? "min-h-0 overflow-y-auto" : "scroll-mt-[var(--page-header-offset,0px)]"
            )}
          >
            {breadcrumbs && (
              <div className="px-4 sm:px-6 md:px-8 pt-4 pb-2">{breadcrumbs}</div>
            )}
            {children}
            {mobileNavigation && (
              <div className="md:hidden pb-[calc(3.5rem+env(safe-area-inset-bottom))]" />
            )}
          </main>
        </div>
        {footer}
        {mobileNavigation && (
          <div className="md:hidden fixed bottom-0 left-0 right-0 z-50">
            {mobileNavigation}
          </div>
        )}
      </div>
    );
  }
);
PageLayout.displayName = "PageLayout";
