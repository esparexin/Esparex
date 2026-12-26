"use client";
import { Field } from "@esparex/ui";
import LocationSelector from "@/components/location/LocationSelector";
import { useLocationSectionModel } from './useLocationSectionModel';

export function LocationSection() {
    const locationSectionModelState = useLocationSectionModel();
    const { isLocationLocked, locationVal, handleSelectLocation, locationError } = locationSectionModelState;

    return (
        <section className="space-y-3" aria-labelledby="location-heading">
            <h2 id="location-heading" className="sr-only">Location</h2>
            <Field label="Where are you located?" labelClassName="text-caption sm:text-small font-medium text-foreground-secondary" required error={locationError as string}>
                <LocationSelector
                    variant="inline"
                    mode="postAd"
                    onLocationSelect={handleSelectLocation}
                    currentDisplay={locationVal?.display}
                    className="h-11 font-normal text-body-lg md:text-body rounded-xl border border-border"
                    disabled={isLocationLocked}
                />
            </Field>
        </section>
    );
}
