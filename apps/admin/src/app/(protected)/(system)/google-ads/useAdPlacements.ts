"use client";
import { useEffect, useState, useCallback } from "react";
import { adminFetch } from "@/lib/api/adminClient";
import { ADMIN_ROUTES } from "@/lib/api/routes";
import { parseAdminResponse } from "@/lib/api/parseAdminResponse";
import { showAdminPopup } from "@/lib/popup/popupEvents";
import type { GoogleAdPlacementDTO } from "@esparex/contracts";

export function useAdPlacements() {

    const [placements, setPlacements] = useState<GoogleAdPlacementDTO[]>([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState("all");
    const [searchInput, setSearchInput] = useState("");
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingPlacement, setEditingPlacement] = useState<GoogleAdPlacementDTO | null>(null);

    const fetchPlacements = useCallback(async () => {
        try {
            const params = new URLSearchParams({
                page: String(page),
                limit: "10",
                status: statusFilter,
            });
            if (searchInput.trim()) {
                params.set("q", searchInput.trim());
            }

            const response = await adminFetch<unknown>(`${ADMIN_ROUTES.GOOGLE_ADS_PLACEMENTS}?${params.toString()}`);
            const parsed = parseAdminResponse<GoogleAdPlacementDTO>(response);

            setPlacements(parsed.items || []);
            setTotal(parsed.pagination?.total ?? parsed.items.length);
        } catch (err: unknown) {
            showAdminPopup({
                type: "error",
                title: "Error",
                message: err instanceof Error ? err.message : "Failed to load Google Ad placements",
            });
        } finally {
            setLoading(false);
        }
    }, [page, statusFilter, searchInput]);

    useEffect(() => {
        let isMounted = true;

        async function load() {
            try {
                const params = new URLSearchParams({
                    page: String(page),
                    limit: "10",
                    status: statusFilter,
                });
                if (searchInput.trim()) {
                    params.set("q", searchInput.trim());
                }

                const response = await adminFetch<unknown>(`${ADMIN_ROUTES.GOOGLE_ADS_PLACEMENTS}?${params.toString()}`);
                const parsed = parseAdminResponse<GoogleAdPlacementDTO>(response);

                if (isMounted) {
                    setPlacements(parsed.items || []);
                    setTotal(parsed.pagination?.total ?? parsed.items.length);
                }
            } catch (err: unknown) {
                if (isMounted) {
                    showAdminPopup({
                        type: "error",
                        title: "Error",
                        message: err instanceof Error ? err.message : "Failed to load Google Ad placements",
                    });
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        }

        void load();

        return () => {
            isMounted = false;
        };
    }, [page, statusFilter, searchInput]);

    return {
        placements, loading, statusFilter, setStatusFilter, searchInput, setSearchInput, page, setPage,
        total, isModalOpen, setIsModalOpen, editingPlacement, setEditingPlacement, fetchPlacements,
    };
}
