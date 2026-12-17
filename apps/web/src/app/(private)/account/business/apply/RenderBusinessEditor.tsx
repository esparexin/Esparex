"use client";
import { BusinessProfileFlow } from "@/components/user/business-registration/BusinessProfileFlow";
import { useBusinessApplication } from './useBusinessApplication';

export function renderBusinessEditor(businessApplicationState: ReturnType<typeof useBusinessApplication>) {
    const { router, user, refreshUser, updateUser, retryBusiness } = businessApplicationState;
    return (
        <BusinessProfileFlow
            mode="registration"
            user={user}
            onRefreshUser={async () => {
                await refreshUser();
                await retryBusiness();
            }}
            onComplete={async () => {
                if (user) {
                    updateUser({
                        ...user,
                        businessStatus: "pending",
                    });
                }
                await refreshUser();
                await retryBusiness();
            }}
            onClose={() => router.push("/account/business")}
        />
    );
}
