import { Button, zIndexStyle } from "@esparex/ui";
import { CheckCircle, MessageCircle, Phone } from "@esparex/ui";
import { useListingActionsView } from './useListingActionsView';
import { renderOwnerControls } from './RenderOwnerControls';
import { renderBuyerControls } from './RenderBuyerControls';
import { renderContactActions } from './RenderContactActions';
import { type ListingBottomActionsProps } from './ListingBottomActionsSupport';

export function ListingBottomActions(props: ListingBottomActionsProps) {
    const useListingActionsViewState = useListingActionsView(props);
    const {
        variant, onChatClick, onRevealPhone, isPhoneLoading, revealedPhone, phoneMessage, isChatLocked,
        policy, phoneButtonLabel, showPhoneMessage, chatLockedMessage,
    } = useListingActionsViewState;

  if (variant === "hidden" || !policy.showContextActionBar) {
    return null;
  }
  if (variant === "owner" || variant === "sold-owner" || variant === "pending-owner" || variant === "expired-owner") {
    // If ad is sold, show only sold status
    if (variant === "sold-owner") {
      return (
        <div className="md:hidden">
          <div className="fixed bottom-0 left-0 right-0 bg-success/10 border-t-2 border-success shadow-lg z-40">
            <div className="px-4 pt-3 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
              <div className="flex items-center justify-center gap-3">
                <CheckCircle className="h-6 w-6 text-success shrink-0" />
                <div className="text-center">
                  <p className="font-semibold text-success">Ad Marked as Sold</p>
                  <p className="text-caption text-foreground-subtle mt-0.5">
                    This ad is now archived and removed from listings
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (variant === "pending-owner") {
      return (
        renderOwnerControls(useListingActionsViewState)
      );
    }

    if (variant === "expired-owner") {
      return (
        renderBuyerControls(useListingActionsViewState)
      );
    }

    // If ad is not sold, show action buttons
    return (
      renderContactActions(useListingActionsViewState)
    );
  }

  // Visitor Action Bar
  if (variant === "visitor") {
    const showPhoneAction = Boolean(onRevealPhone);
    const showChatAction = Boolean(onChatClick) && !isChatLocked;
    const hasVisitorActions = showPhoneAction || showChatAction;

    return (
      <div className="md:hidden">
        <div
          className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-md border-t border-border shadow-lg"
          style={zIndexStyle("listingBottomActions")}
        >
          <div className={`grid gap-2 px-3 pt-2.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] ${showPhoneAction && showChatAction ? "grid-cols-2" : "grid-cols-1"}`}>
            {showPhoneAction ? (
              <Button
                variant="outline"
                onClick={onRevealPhone}
                disabled={isPhoneLoading}
                aria-label={revealedPhone ? `Call ${revealedPhone}` : "Reveal seller phone number"}
                className="w-full h-11 px-2.5 sm:px-3 rounded-xl font-semibold gap-1.5 border-border text-foreground-secondary hover:bg-muted"
              >
                <Phone className="h-4 w-4 shrink-0" />
                <span className="truncate text-caption sm:text-small font-semibold tracking-tight">
                  {phoneButtonLabel}
                </span>
              </Button>
            ) : null}
            {showChatAction ? (
              <Button
                onClick={onChatClick}
                aria-label="Chat with seller"
                className="w-full h-11 px-2.5 sm:px-3 rounded-xl bg-primary hover:bg-primary/90 active:scale-[0.98] text-primary-foreground font-semibold gap-1.5 shadow-md shadow-primary/10 transition-all text-caption sm:text-small"
              >
                <MessageCircle className="h-[18px] w-[18px] shrink-0" />
                <span>Chat</span>
              </Button>
            ) : null}
            {isChatLocked ? (
              <p className={`${hasVisitorActions ? "col-span-full" : ""} px-1 text-caption leading-4 text-foreground-subtle`}>
                {chatLockedMessage}
              </p>
            ) : null}
            {showPhoneMessage && (
              <p className={`${hasVisitorActions ? "col-span-full" : ""} px-1 text-caption leading-4 text-foreground-subtle`}>
                {phoneMessage}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
}
