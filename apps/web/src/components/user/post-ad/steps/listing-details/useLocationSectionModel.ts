"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { usePostAdLocationState, usePostAdAction } from "../../context";
import { useLocationData } from "@/context/LocationContext";
import type { Location } from "@/lib/api/user/locations";
import { LocationFacade, adaptLocationInput } from "@esparex/shared";
import { AdPayload as PostAdFormData } from "@/schemas/adPayload.schema";
import { useStepFieldError } from "../common/Utils";

type SnappedLocation = Location & { formattedAddress?: string; isSnapped?: boolean };

const buildLocationValue = (adapted: ReturnType<typeof adaptLocationInput>): NonNullable<PostAdFormData["location"]> => ({
    city: adapted?.city || "",
    state: adapted?.state,
    display: adapted?.display || "",
    locationId: adapted?.locationId,
    coordinates: adapted?.coordinates,
});

export function useLocationSectionModel() {

    const { setValue, setError } = useFormContext<PostAdFormData>();
    const { isLocationLocked } = usePostAdLocationState();
    const { setLocation: setContextLocation } = usePostAdAction();

    const locationVal = useWatch({ name: "location" });
    const { location } = useLocationData();
    const [userHasInteracted, setUserHasInteracted] = useState(false);

    const {
        city: locCity,
        state: locState,
        coordinates: locCoordinates,
        formattedAddress: locFormattedAddress,
        name: locName,
        locationId: locLocationId,
        isSnapped: locIsSnapped,
    } = (location ?? {}) as Partial<SnappedLocation>;

    const hasSyncedRef = useRef(false);

    const handleSelectLocation = useCallback((loc: Location | null) => {
        if (!loc) {
            setValue("location", {}, {
                shouldValidate: false,
                shouldDirty: true,
                shouldTouch: true
            });
            setContextLocation("", null, {});
            setUserHasInteracted(false);
            return;
        }
        if (!loc.coordinates) return;

        if (!loc.state?.trim()) {
            setError("location.display", {
                type: "manual",
                message: "This area is missing region/state data. Please search for a nearby city or area."
            });
            return;
        }

        setUserHasInteracted(true);
        const adapted = adaptLocationInput(loc);

        if (!adapted || !adapted.coordinates) {
            setError("location.display", {
                type: "manual",
                message: "Valid location with coordinates is required."
            });
            return;
        }

        setContextLocation(adapted.display, adapted.coordinates, {
            city: adapted.city,
            state: adapted.state,
            id: adapted.locationId
        });

        setValue("location", buildLocationValue(adapted), {
            shouldValidate: true,
            shouldDirty: true,
            shouldTouch: true,
        });
    }, [setContextLocation, setValue, setError]);

    useEffect(() => {
        if (locationVal?.coordinates) return;
        if (userHasInteracted) return;
        if (hasSyncedRef.current) return;
        if (!locCity || !locCoordinates || !locState?.trim()) return;

        hasSyncedRef.current = true;

        const adapted = adaptLocationInput({
            city: locCity,
            state: locState,
            coordinates: locCoordinates,
            formattedAddress: locFormattedAddress,
            name: locName,
            locationId: locLocationId,
            isSnapped: locIsSnapped,
            display: LocationFacade.format({ display: locFormattedAddress, name: locName, city: locCity, state: locState })
        });

        if (!adapted) return;

        setContextLocation(adapted.display, adapted.coordinates!, {
            city: adapted.city,
            state: adapted.state,
            id: adapted.locationId,
        });

        setValue(
            "location",
            buildLocationValue(adapted),
            { shouldValidate: true, shouldDirty: false }
        );
    }, [
        locCity,
        locState,
        locCoordinates,
        locFormattedAddress,
        locName,
        locLocationId,
        locIsSnapped,
        setContextLocation,
        setValue,
        userHasInteracted,
        locationVal?.coordinates,
    ]);

    const getFieldError = useStepFieldError(2);
    const locationError = getFieldError("location");

    return { isLocationLocked, locationVal, handleSelectLocation, locationError };
}
