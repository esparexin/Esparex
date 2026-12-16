"use client";
import { useEffect, useMemo, useState } from "react";
import { useAdminLocations } from "@/hooks/useAdminLocations";
import { useAdminQuerySync } from "@/hooks/useAdminQuerySync";
import { getLocationOptions } from "@/lib/api/locations";
import { type Location } from "@/types/location";
import { type LocationsPageContentProps } from './locationParams';

export function useLocationDirectory({
    initialSearch,
    initialStatus,
    initialState,
    initialLevel,
    initialPage,
}: LocationsPageContentProps) {

    const [searchInput, setSearchInput] = useState(initialSearch);
    const [prevInitialSearch, setPrevInitialSearch] = useState(initialSearch);
    if (prevInitialSearch !== initialSearch) {
        setPrevInitialSearch(initialSearch);
        setSearchInput(initialSearch);
    }
    const [stateOptions, setStateOptions] = useState<Location[]>([]);
    const [deletingLocation, setDeletingLocation] = useState<Location | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const filters = useMemo(
        () => ({
            search: initialSearch,
            status: initialStatus as "all" | "active" | "inactive",
            state: initialState || "all",
            level: initialLevel as "all" | "state" | "city" | "area",
        }),
        [initialLevel, initialSearch, initialState, initialStatus]
    );

    const {
        locations,
        states,
        loading,
        error,
        handleToggleStatus,
        handleDelete,
        handleCreate,
        handleUpdate,
        pagination,
    } = useAdminLocations({
        filters,
        page: initialPage,
        limit: 20,
    });

    const confirmDelete = async () => {
        if (!deletingLocation) return;
        setIsDeleting(true);
        const success = await handleDelete(deletingLocation.id);
        setIsDeleting(false);
        if (success) setDeletingLocation(null);
    };

    const { replaceQueryState } = useAdminQuerySync({
        searchInput,
        initialSearch,
        loading,
        initialPage,
        totalPages: pagination.totalPages,
    });

    useEffect(() => {
        let active = true;

        const loadStateOptions = async () => {
            const nextStates = await getLocationOptions({
                level: "state",
                status: "active",
                limit: 100,
            });

            if (active) {
                setStateOptions(nextStates);
            }
        };

        void loadStateOptions();

        return () => {
            active = false;
        };
    }, []);

    return {
        searchInput, setSearchInput, stateOptions, deletingLocation, setDeletingLocation, isDeleting,
        filters, locations, states, loading, error, handleToggleStatus, handleCreate, handleUpdate,
        pagination, confirmDelete, replaceQueryState,
    };
}
