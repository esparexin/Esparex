"use client";
import { Grid } from "@esparex/ui";
import { AD_FORMAT, type AdFormatValue } from "@esparex/contracts";
import { AdPlacementLocationSelect } from "./AdPlacementLocationSelect";
import { usePlacementEditor } from './usePlacementEditor';

export function renderPlacementFormat(placementEditorState: NonNullable<ReturnType<typeof usePlacementEditor>>) {
    const { editingPlacement, setPlacementKey, location, setLocation, format, setFormat } = placementEditorState;
    return (
        <Grid cols={2} gap="sm">
            <div>
                <label className="block text-tiny font-bold uppercase tracking-wider text-foreground-secondary mb-1">Location</label>
                <AdPlacementLocationSelect
                    value={location}
                    isCreating={!editingPlacement}
                    onChange={(nextLoc) => {
                        setLocation(nextLoc);
                        if (!editingPlacement) setPlacementKey(nextLoc);
                    }}
                />
            </div>
            <div>
                <label className="block text-tiny font-bold uppercase tracking-wider text-foreground-secondary mb-1">Format</label>
                <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as AdFormatValue)}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-body text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                    <option value={AD_FORMAT.LEADERBOARD_728x90}>Leaderboard Banner (728x90)</option>
                    <option value={AD_FORMAT.RECTANGLE_300x250}>Medium Rectangle (300x250)</option>
                    <option value={AD_FORMAT.HALF_PAGE_300x600}>Half Page Banner (300x600)</option>
                    <option value={AD_FORMAT.MOBILE_BANNER_320x50}>Mobile Banner (320x50)</option>
                    <option value={AD_FORMAT.RESPONSIVE_AUTO}>Responsive Display (Auto-Scale)</option>
                    <option value={AD_FORMAT.FLUID_NATIVE}>Fluid Native (In-Feed)</option>
                </select>
            </div>
        </Grid>
    );
}
