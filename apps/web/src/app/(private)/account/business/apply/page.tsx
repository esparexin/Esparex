"use client";
import { Button, Container } from "@esparex/ui";
import { PageSection } from "@/components/layout";
import { BusinessProfileFlow } from "@/components/user/business-registration/BusinessProfileFlow";
import { normalizeBusinessStatus } from "@/lib/status/statusNormalization";
import { mapErrorToMessage } from "@/lib/errorMapper";
import { useBusinessApplication } from './useBusinessApplication';
import { renderBusinessAccess } from './RenderBusinessAccess';
import { renderBusinessOverview } from './RenderBusinessOverview';
import { renderApplicationStatus } from './RenderApplicationStatus';
import { renderBusinessEditor } from './RenderBusinessEditor';

export default function BusinessApplyPage() {
    const businessApplicationState = useBusinessApplication();
    const {
        user, refreshUser, businessData, businessError, retryBusiness, isEditing, setIsEditing,
        isHydrated,
    } = businessApplicationState;

    if (!isHydrated) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
            </div>
        );
    }

    if (businessError) {
        return (
            // ui-guard-ignore: nested-container Early-return branch — each Container is mutually exclusive, never nested
            <Container variant="md" className="py-8 sm:py-12">
                <PageSection
                    variant="bordered"
                    title="Unable to verify business status"
                    subtitle={mapErrorToMessage(businessError, "We couldn't verify your current business status. Try again.")}
                >
                    <Button className="w-full mt-2" onClick={() => retryBusiness()}>
                        Retry Verification
                    </Button>
                </PageSection>
            </Container>
        );
    }

    // Require mobile verification before registration
    if (user && !user.isPhoneVerified) {
        return (
            // ui-guard-ignore: nested-container Early-return branch — mutually exclusive Container, never nested
            renderBusinessAccess(businessApplicationState)
        );
    }

    const status = normalizeBusinessStatus(businessData?.status || user?.businessStatus, "none");
    const hasExistingBusiness = Boolean(businessData?.id || user?.businessId);

    // If user clicked edit to update application details (pending or rejected status)
    if (isEditing) {
        return (
            <BusinessProfileFlow
                mode={hasExistingBusiness ? "edit" : "registration"}
                user={user}
                initialBusiness={businessData}
                onRefreshUser={async () => {
                    await refreshUser();
                    await retryBusiness();
                    setIsEditing(false);
                }}
                onComplete={async () => {
                    await refreshUser();
                    await retryBusiness();
                    setIsEditing(false);
                }}
                onClose={() => setIsEditing(false)}
            />
        );
    }

    // State 1: Approved Business (Informational View)
    if (status === "live" || status === "active") {
        return (
            // ui-guard-ignore: nested-container Early-return branch — mutually exclusive Container, never nested
            renderBusinessOverview(businessApplicationState)
        );
    }

    // State 2 & 3: Pending or Rejected Business Application Status
    if (hasExistingBusiness && (status === "pending" || status === "rejected" || status === "suspended")) {
        return (
            // ui-guard-ignore: nested-container Early-return branch — mutually exclusive Container, never nested
            renderApplicationStatus(businessApplicationState)
        );
    }

    // State 4: Fresh Registration Flow (No application)
    return (
        renderBusinessEditor(businessApplicationState)
    );
}
