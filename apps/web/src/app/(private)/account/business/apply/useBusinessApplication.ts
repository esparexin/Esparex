"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCurrentUser as useUser } from "@/hooks/useCurrentUser";
import { useBusiness } from "@/hooks/useBusiness";

export function useBusinessApplication() {

    const router = useRouter();
    const { user, refreshUser, updateUser, loading: authLoading } = useUser();
    const { businessData, isLoading: businessLoading, isFetched: businessFetched, error: businessError, retry: retryBusiness } = useBusiness(user, undefined, {
        includeStats: false,
        silent: true,
    });

    const [isEditing, setIsEditing] = useState(false);

    useEffect(() => {
        document.title = "Business Registration & Status | Esparex";
    }, []);

    const isHydrated = !authLoading && !businessLoading && businessFetched;

    return {
        router, user, refreshUser, updateUser, businessData, businessError, retryBusiness, isEditing,
        setIsEditing, isHydrated,
    };
}
