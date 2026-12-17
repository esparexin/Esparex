"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Plan } from "@esparex/contracts";
import { normalizeSearchParamValue, replaceAdminQueryState } from "@/lib/urlSearchParams";
import { useSubscriptionPlans } from "@/hooks/useSubscriptionPlans";

const PLAN_TYPES = new Set(["all", "FREE_DEFAULT", "AD_PACK", "BOOST_AD", "SPOTLIGHT", "SMART_ALERT"]);

export function usePlans() {

    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const {
        plans,
        loading,
        error,
        isMutating,
        fetchPlans,
        handleArchive,
        handleRestore,
        togglingPlanId,
        onToggleClick,
        confirmToggleStatus,
        cancelToggleStatus,
    } = useSubscriptionPlans();

    const [showModal, setShowModal] = useState(false);
    const [editPlan, setEditPlan] = useState<Plan | null>(null);
    const [archivingPlan, setArchivingPlan] = useState<Plan | null>(null);

    const rawSearch = searchParams.get("q") ?? searchParams.get("search");
    const rawType = searchParams.get("type");
    const search = normalizeSearchParamValue(rawSearch);
    const typeFilter = rawType && PLAN_TYPES.has(rawType) ? rawType : "all";

    const replaceQueryState = (updates: Record<string, string | null | undefined>) =>
        replaceAdminQueryState(router, pathname, searchParams, { search: null, ...updates });

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchPlans({ q: search, type: typeFilter });
        }, 300);
        return () => clearTimeout(timer);
    }, [fetchPlans, search, typeFilter]);

    useEffect(() => {
        replaceAdminQueryState(router, pathname, searchParams, {
            search: null,
            q: search,
            type: typeFilter === "all" ? null : typeFilter,
        });
    }, [pathname, router, search, searchParams, typeFilter]);

    return {
        plans, loading, error, isMutating, fetchPlans, handleArchive, handleRestore, togglingPlanId,
        onToggleClick, confirmToggleStatus, cancelToggleStatus, showModal, setShowModal, editPlan,
        setEditPlan, archivingPlan, setArchivingPlan, search, typeFilter, replaceQueryState,
    };
}
