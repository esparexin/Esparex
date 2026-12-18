"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Plan } from "@esparex/contracts";
import { normalizeSearchParamValue, replaceAdminQueryState } from "@/lib/urlSearchParams";
import { useSubscriptionPlans } from "@/hooks/useSubscriptionPlans";

export function useBusinessPlans() {

    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const {
        plans,
        loading,
        error,
        isMutating,
        fetchPlans,
        togglingPlanId,
        onToggleClick,
        confirmToggleStatus,
        cancelToggleStatus,
    } = useSubscriptionPlans();

    const [showModal, setShowModal] = useState(false);
    const [editPlan, setEditPlan] = useState<Plan | null>(null);

    const rawSearch = searchParams.get("q") ?? searchParams.get("search");
    const search = normalizeSearchParamValue(rawSearch);

    const replaceQueryState = (updates: Record<string, string | null | undefined>) =>
        replaceAdminQueryState(router, pathname, searchParams, { search: null, ...updates });

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchPlans({ q: search, userType: "business" });
        }, 300);
        return () => clearTimeout(timer);
    }, [fetchPlans, search]);

    useEffect(() => {
        replaceAdminQueryState(router, pathname, searchParams, {
            search: null,
            q: search,
        });
    }, [pathname, router, search, searchParams]);

    return {
        plans, loading, error, isMutating, fetchPlans, togglingPlanId, onToggleClick,
        confirmToggleStatus, cancelToggleStatus, showModal, setShowModal, editPlan, setEditPlan, search,
        replaceQueryState,
    };
}
