import { usePathname } from "next/navigation";
import { getMobileChromePolicy } from "@/lib/mobile/chromePolicy";
import { type ListingBottomActionsProps } from './ListingBottomActionsSupport';

export function useListingActionsView({
  variant,
  isSpotlight = false,
  onEditClick,
  onDeleteClick,
  onMarkSoldClick,
  onPromoteClick,
  onChatClick,
  onRevealPhone,
  isPhoneLoading,
  revealedPhone,
  phoneMessage,
  isChatLocked,
}: ListingBottomActionsProps) {

  const pathname = usePathname();
  const policy = getMobileChromePolicy(pathname);
  const phoneButtonLabel = isPhoneLoading
    ? "Loading..."
    : (revealedPhone || "Show number");
  const showPhoneMessage = Boolean(phoneMessage);
  const chatLockedMessage = "This listing is no longer accepting messages";

    return {
        variant, isSpotlight, onEditClick, onDeleteClick, onMarkSoldClick, onPromoteClick, onChatClick,
        onRevealPhone, isPhoneLoading, revealedPhone, phoneMessage, isChatLocked, policy,
        phoneButtonLabel, showPhoneMessage, chatLockedMessage,
    };
}
