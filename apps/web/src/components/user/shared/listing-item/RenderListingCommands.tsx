"use client";
import { Trash2, RefreshCw, CheckSquare, PowerOff, Power, MoreVertical, Share2, Sparkles, Button, StatusChip } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@esparex/ui";
import { type ListingItemActionsProps } from './listingItemActionsTypes';

export function renderListingCommands(props: ListingItemActionsProps) {
    const {
        status, title, detailHref, showStatusBadge, showDeactivate, showActivate, showMarkSold,
        showRenew, showBoost, showDelete, hasOverflowItems, isActive, onDelete, onRenew, onDeactivate,
        onActivate, onMarkSold, onBoost,
    } = props;
    return (
        <div
          className={cn(
            "w-full flex items-center gap-1",
            showStatusBadge ? "justify-between" : "justify-end"
          )}
        >
          {showStatusBadge && (
            <div className="[&>*]:!text-tiny [&>*]:!font-semibold [&>*]:!px-1.5 [&>*]:!py-[3px] [&>*]:!rounded [&>*]:!leading-none shrink-0">
              <StatusChip status={status} />
            </div>
          )}

          {hasOverflowItems ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="More actions"
                  className={cn(
                    "size-7 md:size-6 flex items-center justify-center cursor-pointer p-0",
                    "rounded text-muted-foreground",
                    "hover:text-foreground hover:bg-muted",
                    "relative before:absolute before:-inset-2 before:content-['']",
                    "focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
                  )}
                >
                  <MoreVertical className="size-[theme(spacing[3.5])]" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                sideOffset={4}
                className="min-w-[140px] p-1 shadow-md border border-border bg-card"
              >
                {showMarkSold && (
                  <DropdownMenuItem
                    onClick={onMarkSold}
                    className="text-success-dark focus:text-success-dark focus:bg-success/10 cursor-pointer text-tiny font-medium py-1 px-2 flex items-center"
                  >
                    <CheckSquare className="h-3 w-3 mr-1.5 shrink-0" />
                    Mark as Sold
                  </DropdownMenuItem>
                )}
                {showDeactivate && (
                  <DropdownMenuItem
                    onClick={onDeactivate}
                    className="text-warning-dark focus:text-warning-dark focus:bg-warning/10 cursor-pointer text-tiny font-medium py-1 px-2 flex items-center"
                  >
                    <PowerOff className="h-3 w-3 mr-1.5 shrink-0" />
                    Deactivate
                  </DropdownMenuItem>
                )}
                {showActivate && (
                  <DropdownMenuItem
                    onClick={onActivate}
                    className="text-primary focus:text-primary focus:bg-primary/10 cursor-pointer text-tiny font-medium py-1 px-2 flex items-center"
                  >
                    <Power className="h-3 w-3 mr-1.5 shrink-0" />
                    Activate
                  </DropdownMenuItem>
                )}
                {showBoost && (
                  <DropdownMenuItem
                    onClick={onBoost}
                    className="text-warning-dark focus:text-warning-dark focus:bg-warning/10 cursor-pointer text-tiny font-medium py-1 px-2 flex items-center"
                  >
                    <Sparkles className="h-3 w-3 mr-1.5 shrink-0 text-warning" />
                    Apply Boost / Spotlight
                  </DropdownMenuItem>
                )}
                {showRenew && (
                  <DropdownMenuItem
                    onClick={onRenew}
                    className="text-primary focus:text-primary focus:bg-primary/10 cursor-pointer text-tiny font-medium py-1 px-2 flex items-center"
                  >
                    <RefreshCw className="h-3 w-3 mr-1.5 shrink-0" />
                    Renew
                  </DropdownMenuItem>
                )}
                {(showMarkSold || showDeactivate || showActivate || showRenew) &&
                  showDelete && <DropdownMenuSeparator className="my-1" />}
                {detailHref && isActive && (
                  <DropdownMenuItem
                    onClick={() => {
                      if (typeof window !== "undefined" && navigator.share) {
                        void navigator.share({ title, url: detailHref });
                      } else {
                        void navigator.clipboard.writeText(
                          window.location.origin + detailHref
                        );
                      }
                    }}
                    className="cursor-pointer text-tiny font-medium py-1 px-2 flex items-center text-foreground"
                  >
                    <Share2 className="h-3 w-3 mr-1.5 shrink-0" />
                    Share
                  </DropdownMenuItem>
                )}
                {showDelete && (
                  <DropdownMenuItem
                    onClick={onDelete}
                    className="text-destructive focus:text-destructive focus:bg-destructive/10 cursor-pointer text-tiny font-medium py-1 px-2 flex items-center"
                  >
                    <Trash2 className="h-3 w-3 mr-1.5 shrink-0" />
                    Delete
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : showStatusBadge ? (
            <span className="h-6 w-6 shrink-0" aria-hidden="true" />
          ) : null}
        </div>
    );
}
