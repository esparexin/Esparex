"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Building2 } from "@esparex/ui";

import { useAuth } from "@/context/AuthContext";
import { useBusiness } from "@/hooks/useBusiness";
import { Button } from "@esparex/ui";
import { isBusinessActiveStatus } from "@/lib/status/statusNormalization";
import { canPublishBusiness } from "@/guards/businessGuards";
import { BusinessListingPageBackdrop } from "./BusinessListingPageBackdrop";

interface BusinessListingGatePageProps {
    listingTypeLabel: string;
    children: ReactNode;
    contentContainerClassName: string;
}

export function BusinessListingGatePage({
    listingTypeLabel,
    children,
    contentContainerClassName,
}: BusinessListingGatePageProps) {
    const router = useRouter();
    const { user } = useAuth();
    const { businessData, isLoading, isFetched } = useBusiness(user, undefined, {
        includeStats: false,
    });

    if (isLoading || !isFetched) {
        return (
            <div className="min-h-screen bg-muted flex items-center justify-center p-4">
                <div className="text-muted-foreground font-medium">Checking business verification...</div>
            </div>
        );
    }

    const isLive = isBusinessActiveStatus(businessData?.status) || canPublishBusiness(businessData?.status) || isBusinessActiveStatus(user?.businessStatus);
    if (!isLive) {
        return (
            <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
                <div className="bg-card border border-border p-8 rounded-2xl shadow-xl max-w-sm w-full text-center space-y-6">
                    <div className="w-16 h-16 bg-warning/10 text-warning-dark dark:text-warning rounded-full flex items-center justify-center mx-auto mb-2">
                        <Building2 className="w-8 h-8" />
                    </div>
                    <h1 className="text-h3 font-bold text-foreground">Business Verification Required</h1>
                    <p className="text-body text-foreground-secondary">
                        Only admin-verified business accounts can post {listingTypeLabel}. Your account is{" "}
                        <strong>{businessData?.status ?? "not registered"}</strong>.
                    </p>
                    <Button
                        onClick={() => router.push("/account/business")}
                        className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 font-bold"
                    >
                        Go to Business Hub
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className={contentContainerClassName}>
            <BusinessListingPageBackdrop listingType={listingTypeLabel} />
            {children}
        </div>
    );
}
