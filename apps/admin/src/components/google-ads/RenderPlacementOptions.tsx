"use client";
import { Grid } from "@esparex/ui";
import { GOOGLE_AD_STATUS, AD_FALLBACK_STRATEGY, type GoogleAdStatusValue, type AdFallbackStrategyValue } from "@esparex/contracts";
import { usePlacementEditor } from './usePlacementEditor';

export function renderPlacementOptions(placementEditorState: NonNullable<ReturnType<typeof usePlacementEditor>>) {
    const { status, setStatus, fallbackStrategy, setFallbackStrategy } = placementEditorState;
    return (
        <Grid cols={2} gap="sm" className="pt-2">
            <div>
                <label className="block text-tiny font-bold uppercase tracking-wider text-foreground-secondary mb-1">Status</label>
                <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as GoogleAdStatusValue)}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-body text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                    <option value={GOOGLE_AD_STATUS.ACTIVE}>Active</option>
                    <option value={GOOGLE_AD_STATUS.PAUSED}>Paused</option>
                    <option value={GOOGLE_AD_STATUS.SCHEDULED}>Scheduled</option>
                </select>
            </div>
            <div>
                <label className="block text-tiny font-bold uppercase tracking-wider text-foreground-secondary mb-1">Fallback Strategy</label>
                <select
                    value={fallbackStrategy}
                    onChange={(e) => setFallbackStrategy(e.target.value as AdFallbackStrategyValue)}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-body text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                    <option value={AD_FALLBACK_STRATEGY.COLLAPSE}>Collapse Container</option>
                    <option value={AD_FALLBACK_STRATEGY.INTERNAL_PROMO}>Internal Promo Banner</option>
                </select>
            </div>
        </Grid>
    );
}
