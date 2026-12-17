"use client";
import { useState, useRef } from "react";
import { type ModerationItem } from "@/components/moderation/moderationTypes";
import { fetchAdminAdDetail } from "@/lib/api/moderation";
import { normalizeModerationAd } from "@/components/moderation/normalizeModerationAd";
import { useAdminMutation } from "@/hooks/useAdminMutation";

interface UseAdActionsProps {
    items: ModerationItem[];
    entityLabel: string;
    entityLabelPlural: string;
    refresh: () => void;
    selectedIds: string[];
    setSelectedIds: (ids: string[]) => void;
}

export function useAdReview({
    items: _items,
    entityLabel,
    entityLabelPlural,
    refresh,
    selectedIds,
    setSelectedIds
}: UseAdActionsProps) {

    // Modal States
    const [viewModalOpen, setViewModalOpen] = useState(false);
    const [viewAd, setViewAd] = useState<ModerationItem | null>(null);
    const [viewLoading, setViewLoading] = useState(false);
    const [viewError, setViewError] = useState("");

    const { isPending: isMutating, runMutation } = useAdminMutation();
    const [rejectModalOpen, setRejectModalOpen] = useState(false);
    const [rejectTargetIds, setRejectTargetIds] = useState<string[]>([]);
    const [rejectTitle, setRejectTitle] = useState<string | undefined>(undefined);

    // Hardened Confirmation States (Standardized Replacement for window.confirm)
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [deleteTargetIds, setDeleteTargetIds] = useState<string[]>([]);
    const [deleteDisplayTitle, setDeleteDisplayTitle] = useState<string | undefined>(undefined);

    const [banModalOpen, setBanModalOpen] = useState(false);
    const [banTargetSellerId, setBanTargetSellerId] = useState<string | null>(null);
    const [banTargetSellerName, setBanTargetSellerName] = useState<string | undefined>(undefined);

    const lastRequestId = useRef(0);

    const resolveAdId = (item: ModerationItem) => {
        const nestedAd = (item as ModerationItem & { ad?: { _id?: string; id?: string } }).ad;
        return item.adId || item.id || nestedAd?._id || nestedAd?.id;
    };

    // Handlers
    const handleView = async (item: ModerationItem) => {
        const requestId = ++lastRequestId.current;
        const targetId = resolveAdId(item);

        setViewModalOpen(true);
        setViewAd(item);
        setViewLoading(true);
        setViewError("");

        if (!targetId) {
            setViewError(`Could not resolve ${entityLabel} ID`);
            setViewLoading(false);
            return;
        }

        try {
            const detail = await fetchAdminAdDetail(targetId);
            if (requestId !== lastRequestId.current) return;
            setViewAd(normalizeModerationAd(detail));
        } catch (detailError) {
            if (requestId !== lastRequestId.current) return;
            setViewError(detailError instanceof Error ? detailError.message : `Failed to load ${entityLabel} details`);
        } finally {
            if (requestId === lastRequestId.current) {
                setViewLoading(false);
            }
        }
    };

    return {
        entityLabel, entityLabelPlural, refresh, selectedIds, setSelectedIds, viewModalOpen,
        setViewModalOpen, viewAd, setViewAd, viewLoading, viewError, setViewError, isMutating,
        runMutation, rejectModalOpen, setRejectModalOpen, rejectTargetIds, setRejectTargetIds,
        rejectTitle, setRejectTitle, deleteModalOpen, setDeleteModalOpen, deleteTargetIds,
        setDeleteTargetIds, deleteDisplayTitle, setDeleteDisplayTitle, banModalOpen, setBanModalOpen,
        banTargetSellerId, setBanTargetSellerId, banTargetSellerName, setBanTargetSellerName,
        handleView,
    };
}
