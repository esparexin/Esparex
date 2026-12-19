"use client";
import { focusSheetTrigger } from "@/hooks/useVisualViewport";
import { Bell, Button, DropdownMenu, DropdownMenuContent, DropdownMenuTrigger, Z_INDEX } from "@esparex/ui";
import logger from "@/lib/logger";
import { NotificationDrawer } from "@/components/user/NotificationDrawer";
import { NotificationDropdownBody } from "./NotificationDropdownBody";
import { getPageRoute } from "@/lib/routeUtils";
import { useNotificationBellDropdownModel } from './useNotificationBellDropdownModel';

export function NotificationBellDropdown(...args: Parameters<typeof useNotificationBellDropdownModel>) {
    const notificationBellDropdownModelState = useNotificationBellDropdownModel(...args);
    const {
        unreadCount, variant, router, pathname, open, setOpen, notifications, markReadMutation,
        markAllReadMutation, handleNotificationSelect, handleOpenChange, triggerClassName,
        iconClassName,
    } = notificationBellDropdownModelState;

    if (variant === "mobile") {
        return (
            <NotificationDrawer
                open={open}
                onOpenChange={handleOpenChange}
                notifications={notifications}
                unreadCount={unreadCount}
                onMarkRead={(id) => markReadMutation.mutateAsync(id).then(() => undefined).catch((err) => { logger.warn("[notifications] mark-read failed:", err); })}
                onMarkAllRead={() => markAllReadMutation.mutateAsync().then(() => undefined).catch((err) => { logger.warn("[notifications] mark-all-read failed:", err); })}
                onSelect={handleNotificationSelect}
                trigger={
                    <Button
                        onClickCapture={focusSheetTrigger}
                        data-focus-fallback="header-notifications"
                        variant="ghost"
                        size="icon"
                        className={triggerClassName}
                        aria-label={unreadCount > 0 ? `${unreadCount} unread notifications` : "Notifications"}
                    >
                        <Bell className={iconClassName} />
                        {unreadCount > 0 ? (
                            <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full border-2 border-background bg-destructive" />
                        ) : null}
                    </Button>
                }
            />
        );
    }

    return (
        <DropdownMenu key={pathname} modal={false} open={open} onOpenChange={handleOpenChange}>
            <DropdownMenuTrigger asChild>
                <Button
                    id="header-notifications"
                    variant="ghost"
                    size="icon"
                    className={triggerClassName}
                    aria-label={unreadCount > 0 ? `${unreadCount} unread notifications` : "Notifications"}
                >
                    <Bell className={iconClassName} />
                    {unreadCount > 0 ? (
                        <span className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-background bg-destructive px-1 text-tiny font-bold text-destructive-foreground shadow-sm animate-in zoom-in-50">
                            {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                    ) : null}
                </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="w-[min(90vw,22rem)] rounded-2xl border border-border bg-popover text-popover-foreground p-0 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
                // design-token-ignore: z-index must use Z_INDEX token via inline style per zIndex.ts governance
                style={{ zIndex: Z_INDEX.userHeaderDropdown }}
                onPointerDownOutside={(e) => {
                    if ((e.target as HTMLElement | null)?.closest('[data-slot="dropdown-menu-trigger"]')) {
                        e.preventDefault();
                    }
                    setOpen(false);
                }}
                onInteractOutside={() => setOpen(false)}
            >
                <NotificationDropdownBody
                    notifications={notifications}
                    unreadCount={unreadCount}
                    onMarkAllRead={() => markAllReadMutation.mutate()}
                    isMarkingAllRead={markAllReadMutation.isPending}
                    onSelectNotification={handleNotificationSelect}
                    isMarkingRead={markReadMutation.isPending}
                    onViewAll={() => {
                        setOpen(false);
                        void router.push(getPageRoute("smart-alerts"));
                    }}
                />
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
