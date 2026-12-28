"use client";
import type { User } from "@esparex/contracts";
import { type ProfileTabValue } from "@/config/navigation";
import type { ProfileUser } from "@/components/user/profile/types";
import type { UserPage } from "@/lib/routeUtils";
import type { ListingStatsResponse } from "@/lib/api/user/listings";
import type { ConversationListView } from "@/lib/api/chatApi";
import type { IConversationDTO } from "@esparex/contracts";
import { MyListingsTab } from "./tabs/MyListingsTab";
import type { useDynamicPlans } from "@/hooks/useDynamicPlans";
import type { useBusiness } from "@/hooks/useBusiness";
import type { useSmartAlerts } from "@/hooks/useSmartAlerts";

export interface ProfileTabContentRouterProps {
  activeTab: ProfileTabValue;
  user: ProfileUser | null;
  onTabChange: (tab: ProfileTabValue) => void;
  onLogout: (options?: { skipServerLogout?: boolean }) => void | Promise<void>;
  renderTabBadge: (tabKey: ProfileTabValue) => React.ReactNode;
  onUpdateUser: (userData: User) => void;
  setIsPersonalTabDirty: (isDirty: boolean) => void;
  adCounts: ListingStatsResponse | null | undefined;
  navigateTo: (page: UserPage, adId?: string | number, category?: string, businessId?: string, serviceId?: string | number) => void;
  normalizedBusinessStatus: Parameters<typeof MyListingsTab>[0]["businessStatus"];
  initialListingSubTab?: "ads" | "services" | "spare-parts";
  initialConversationId?: string;
  initialMessagesView?: ConversationListView;
  initialConversation?: IConversationDTO | null;
  plansState: ReturnType<typeof useDynamicPlans>;
  businessState: ReturnType<typeof useBusiness>;
  setShowDeleteDialog: (show: boolean) => void;
  smartAlertsState: ReturnType<typeof useSmartAlerts>;
}
