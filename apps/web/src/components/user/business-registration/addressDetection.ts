import { normalizeLocationName } from "@/lib/location/locationService";
import { LocationFacade, toCanonicalGeoPoint as normalizeCoordinates } from "@esparex/shared";
import type { AppLocation, AppLocationSource } from "@/types/location";
import type { StepBaseProps } from "./types";

export type StepAddressProps = StepBaseProps;

export const asOptionalString = (value: unknown): string => {
    if (typeof value !== "string") return "";
    return value.trim();
};

const buildDetectedLocationDisplay = (location: AppLocation): string =>
    normalizeLocationName(
        LocationFacade.format(location) || "Current location",
    );

export const getCurrentLocationSourceLabel = (source: AppLocationSource | ""): string => {
    if (source === "auto") return "GPS";
    if (source === "ip") return "IP";
    return "";
};

export const applyDetectedCurrentLocation = ({
    detectedLocation,
    setFormData,
}: {
    detectedLocation: AppLocation;
    setFormData: StepAddressProps["setFormData"];
}) => {
    const normalizedCoordinates = normalizeCoordinates(detectedLocation.coordinates);
    const display = buildDetectedLocationDisplay(detectedLocation);

    setFormData((previous) => ({
        ...previous,
        currentLocationDisplay: display,
        currentLocationSource: detectedLocation.source || "auto",
        currentLocationCity: detectedLocation.city || previous.currentLocationCity,
        currentLocationState: detectedLocation.state || previous.currentLocationState,
        currentLocationPincode: detectedLocation.pincode || previous.currentLocationPincode,
        currentLocationCountry: detectedLocation.country || previous.currentLocationCountry,
        coordinates: normalizedCoordinates || null,
        isSnapped: detectedLocation.isSnapped,
    }));
};
