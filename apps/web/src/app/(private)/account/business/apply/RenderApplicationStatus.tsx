"use client";
import { Container } from "@esparex/ui";
import { BusinessApplicationStatus } from "@/components/user/profile/BusinessApplicationStatus";
import { useBusinessApplication } from './useBusinessApplication';

export function renderApplicationStatus(businessApplicationState: ReturnType<typeof useBusinessApplication>) {
    const { router, refreshUser, businessData, retryBusiness, setIsEditing } = businessApplicationState;
    return (
        <Container variant="md" className="py-8 sm:py-12">
            <BusinessApplicationStatus
                businessData={businessData}
                onEditApplication={() => setIsEditing(true)}
                navigateToBusinessTab={() => router.push("/account/business")}
                onWithdraw={async () => {
                    await refreshUser();
                    await retryBusiness();
                }}
            />
        </Container>
    );
}
