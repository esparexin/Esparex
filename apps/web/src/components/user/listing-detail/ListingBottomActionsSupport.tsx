import { focusSheetTrigger } from "@/hooks/useVisualViewport";
import { Button } from "@esparex/ui";
import { TrendingUp, Sparkles } from "@esparex/ui";
import { ActionBarVariant } from "@/lib/logic/bottomBarActions";

export function SpotlightOrBoostButton({ isSpotlight, onPromoteClick }: { isSpotlight: boolean; onPromoteClick?: () => void }) {
  if (isSpotlight) {
    return (
      <div className="flex flex-col items-center justify-center gap-0.5 h-11 px-1 text-tiny font-bold rounded-xl bg-warning/10 border border-warning/30 text-foreground select-none">
        <Sparkles className="h-4 w-4 text-warning fill-current" />
        Spotlight
      </div>
    );
  }
  return (
    <Button variant="outline" className="flex flex-col gap-1 h-11 text-tiny rounded-xl bg-primary hover:bg-primary/90 hover:text-primary-foreground border-none text-primary-foreground" data-focus-fallback="owner-promote" onClickCapture={focusSheetTrigger} onClick={onPromoteClick}>
      <TrendingUp className="h-5 w-5" />
      Boost
    </Button>
  );
}

export interface ListingBottomActionsProps {
  variant: ActionBarVariant;
  isSpotlight?: boolean;
  onEditClick?: () => void;
  onDeleteClick?: () => void;
  onMarkSoldClick?: () => void;
  onPromoteClick?: () => void;
  onChatClick?: () => void;
  onRevealPhone?: () => void;
  isPhoneLoading?: boolean;
  revealedPhone?: string | null;
  phoneMessage?: string | null;
  isChatLocked?: boolean;
}
