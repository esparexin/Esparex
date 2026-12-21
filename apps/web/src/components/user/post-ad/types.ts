import { UserPage } from "@/lib/routeUtils";
export interface PostAdWizardProps {
  onDismiss?: () => void;
  navigateTo: (
    page: UserPage,
    adId?: string | number,
    category?: string,
    businessId?: string,
    serviceId?: string
  ) => void;
  editAdId?: string;
}
