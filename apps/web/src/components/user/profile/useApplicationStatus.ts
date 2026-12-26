import { useState } from "react";
import { normalizeBusinessStatus } from "@/lib/status/statusNormalization";
import { withdrawBusiness } from "@/lib/api/user/businesses";
import { notify } from "@/lib/feedback";
import { type BusinessApplicationStatusProps } from './businessApplicationStatusTypes';

export function useApplicationStatus({
    businessData,
    onEditApplication,
    navigateToBusinessTab,
    onWithdraw,
}: BusinessApplicationStatusProps) {

    const [isWithdrawing, setIsWithdrawing] = useState(false);
    const [showWithdrawDialog, setShowWithdrawDialog] = useState(false);
    const status = businessData ? normalizeBusinessStatus(businessData.status, "none") : "none";
    const businessLabel = businessData?.name || "Pending Business";
    const category = businessData?.businessType ?? businessData?.businessTypes?.[0];

    const confirmWithdraw = async () => {
        if (isWithdrawing) return;
        setIsWithdrawing(true);
        try {
            await withdrawBusiness();
            setShowWithdrawDialog(false);
            notify.success("Business application withdrawn successfully");
            onWithdraw?.();
        } catch {
            notify.error("Failed to withdraw application");
        } finally {
            setIsWithdrawing(false);
        }
    };

    return {
        businessData, onEditApplication, navigateToBusinessTab, isWithdrawing, showWithdrawDialog,
        setShowWithdrawDialog, status, businessLabel, category, confirmWithdraw,
    };
}
