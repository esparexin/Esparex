"use client";
import { useState } from "react";
import { AD_PLACEMENT_LOCATION, AD_FORMAT, GOOGLE_AD_STATUS, AD_FALLBACK_STRATEGY, type AdPlacementLocationValue, type AdFormatValue, type GoogleAdStatusValue, type AdFallbackStrategyValue, type GoogleAdPlacementDTO } from "@esparex/contracts";

export interface GoogleAdModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: Partial<GoogleAdPlacementDTO>) => Promise<boolean>;
    editingPlacement: GoogleAdPlacementDTO | null;
}

export function usePlacementEditor({ isOpen, onClose, onSave, editingPlacement }: GoogleAdModalProps) {

    const [name, setName] = useState("");
    const [placementKey, setPlacementKey] = useState("");
    const [adSlotId, setAdSlotId] = useState("");
    const [location, setLocation] = useState<AdPlacementLocationValue>(AD_PLACEMENT_LOCATION.HOMEPAGE_HERO);
    const [format, setFormat] = useState<AdFormatValue>(AD_FORMAT.LEADERBOARD_728x90);
    const [status, setStatus] = useState<GoogleAdStatusValue>(GOOGLE_AD_STATUS.ACTIVE);
    const [fallbackStrategy, setFallbackStrategy] = useState<AdFallbackStrategyValue>(AD_FALLBACK_STRATEGY.COLLAPSE);
    const [viewports, setViewports] = useState<("desktop" | "tablet" | "mobile")[]>(["desktop", "tablet", "mobile"]);
    const [submitting, setSubmitting] = useState(false);
    const [prevPlacementSyncKey, setPrevPlacementSyncKey] = useState<string | null>(null);

    const currentSyncKey = isOpen ? (editingPlacement ? editingPlacement.id : "__NEW__") : null;
    if (currentSyncKey !== prevPlacementSyncKey) {
        setPrevPlacementSyncKey(currentSyncKey);
        if (editingPlacement) {
            setName(editingPlacement.name);
            setPlacementKey(editingPlacement.placementKey);
            setAdSlotId(editingPlacement.adSlotId);
            setLocation(editingPlacement.location);
            setFormat(editingPlacement.format);
            setStatus(editingPlacement.status);
            setFallbackStrategy(editingPlacement.fallbackStrategy || AD_FALLBACK_STRATEGY.COLLAPSE);
            setViewports(editingPlacement.viewports || ["desktop", "tablet", "mobile"]);
        } else {
            setName("");
            setPlacementKey("homepage_hero_top");
            setAdSlotId("");
            setLocation(AD_PLACEMENT_LOCATION.HOMEPAGE_HERO);
            setFormat(AD_FORMAT.LEADERBOARD_728x90);
            setStatus(GOOGLE_AD_STATUS.ACTIVE);
            setFallbackStrategy(AD_FALLBACK_STRATEGY.COLLAPSE);
            setViewports(["desktop", "tablet", "mobile"]);
        }
    }

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const success = await onSave({ name, placementKey, adSlotId, location, format, status, fallbackStrategy, viewports });
            if (success) onClose();
        } finally {
            setSubmitting(false);
        }
    };

    const toggleViewport = (vp: "desktop" | "tablet" | "mobile") => {
        setViewports((prev) => prev.includes(vp) ? prev.filter((item) => item !== vp) : [...prev, vp]);
    };

    return {
        isOpen, onClose, editingPlacement, name, setName, placementKey, setPlacementKey, adSlotId,
        setAdSlotId, location, setLocation, format, setFormat, status, setStatus, fallbackStrategy,
        setFallbackStrategy, viewports, submitting, handleSubmit, toggleViewport,
    };
}
