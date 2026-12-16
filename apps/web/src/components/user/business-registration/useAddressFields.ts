import { useEffect, useMemo, useRef, useState } from "react";
import logger from "@/lib/logger";
import { getCurrentLocationResult } from "@/lib/location/locationService";
import { toCanonicalGeoPoint as normalizeCoordinates } from "@esparex/shared";
import { type StepAddressProps, asOptionalString, getCurrentLocationSourceLabel, applyDetectedCurrentLocation } from './addressDetection';

export function useAddressFields({
    formData,
    setFormData,
}: StepAddressProps) {

    const [isDetectingLocation, setIsDetectingLocation] = useState(false);
    const [detectFeedback, setDetectFeedback] = useState<string | null>(null);
    const addressSectionRef = useRef<HTMLDivElement>(null);

    const hasCurrentLocation = useMemo(
        () => Boolean(asOptionalString(formData.currentLocationDisplay) && formData.coordinates),
        [formData.coordinates, formData.currentLocationDisplay],
    );
    const scrollToAddress = () => {
        setTimeout(() => {
            const container = document.getElementById("business-wizard-body");
            const target = addressSectionRef.current || document.getElementById("reg-full-address");
            if (container && target) {
                const containerRect = container.getBoundingClientRect();
                const targetRect = target.getBoundingClientRect();
                const targetScroll = container.scrollTop + (targetRect.top - containerRect.top) - 16;
                container.scrollTo({ top: Math.max(0, targetScroll), behavior: "smooth" });
            } else if (target) {
                target.scrollIntoView({ behavior: "smooth", block: "start" });
            }
            const textarea = document.getElementById("reg-full-address");
            textarea?.focus({ preventScroll: true });
        }, 150);
    };

    const previousHasLocationRef = useRef(hasCurrentLocation);

    useEffect(() => {
        if (!previousHasLocationRef.current && hasCurrentLocation) {
            scrollToAddress();
        }
        previousHasLocationRef.current = hasCurrentLocation;
        return undefined;
    }, [hasCurrentLocation]);
    const currentLocationError = formData.errors?.currentLocationDisplay || formData.errors?.coordinates;
    const sourceLabel = getCurrentLocationSourceLabel(formData.currentLocationSource);

    // B4: Clear GPS feedback on unmount to prevent stale error on re-mount
    useEffect(() => {
        return () => {
            setDetectFeedback(null);
        };
    }, []);

    const handleDetectCurrentLocation = async () => {
        setIsDetectingLocation(true);
        setDetectFeedback(null);

        try {
            const detectionResult = await getCurrentLocationResult({
                allowApproximateFallback: false,
                enableHighAccuracy: true,
                maximumAgeMs: 0,
            });

            if (!detectionResult.location) {
                setDetectFeedback(detectionResult.failure?.message || "Use current location to continue.");
                return;
            }

            const normalizedCoordinates = normalizeCoordinates(detectionResult.location.coordinates);
            if (!normalizedCoordinates) {
                setDetectFeedback("We found your location, but could not save the coordinates. Try again.");
                return;
            }

            applyDetectedCurrentLocation({
                detectedLocation: detectionResult.location,
                setFormData,
            });

            scrollToAddress();
        } catch (error) {
            logger.error("Current location detection failed", error);
            setDetectFeedback("We couldn't detect your current location right now. Please try again.");
        } finally {
            setIsDetectingLocation(false);
        }
    };

    return {
        formData, setFormData, isDetectingLocation, detectFeedback, addressSectionRef,
        hasCurrentLocation, currentLocationError, sourceLabel, handleDetectCurrentLocation,
    };
}
