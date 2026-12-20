import { focusFormControl } from "@/lib/formHelpers";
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
    const addressRef = useRef<HTMLTextAreaElement>(null);

    const hasCurrentLocation = useMemo(
        () => Boolean(asOptionalString(formData.currentLocationDisplay) && formData.coordinates),
        [formData.coordinates, formData.currentLocationDisplay],
    );
    const previousHasLocationRef = useRef(hasCurrentLocation);

    useEffect(() => {
        if (!previousHasLocationRef.current && hasCurrentLocation) {
            focusFormControl(addressRef.current);
        }
        previousHasLocationRef.current = hasCurrentLocation;
    }, [hasCurrentLocation]);
    const currentLocationError = formData.errors?.currentLocationDisplay || formData.errors?.coordinates;
    const sourceLabel = getCurrentLocationSourceLabel(formData.currentLocationSource);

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
        } catch (error) {
            logger.error("Current location detection failed", error);
            setDetectFeedback("We couldn't detect your current location right now. Please try again.");
        } finally {
            setIsDetectingLocation(false);
        }
    };

    return {
        formData, setFormData, isDetectingLocation, detectFeedback, addressRef,
        hasCurrentLocation, currentLocationError, sourceLabel, handleDetectCurrentLocation,
    };
}
