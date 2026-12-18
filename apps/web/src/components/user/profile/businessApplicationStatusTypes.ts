import { type Business } from "@/lib/api/user/businesses";

export interface BusinessApplicationStatusProps {
    businessData: Business | null;
    onEditApplication?: () => void;
    navigateToBusinessTab?: () => void;
    onWithdraw?: () => void;
}
