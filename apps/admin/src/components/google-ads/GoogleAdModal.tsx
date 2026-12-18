"use client";
import { Tag, Stack, Grid, Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, Button } from "@esparex/ui";
import { type GoogleAdModalProps, usePlacementEditor } from './usePlacementEditor';
import { renderPlacementFormat } from './RenderPlacementFormat';
import { renderPlacementOptions } from './RenderPlacementOptions';

export function GoogleAdModal(props: GoogleAdModalProps) {
    const placementEditorState = usePlacementEditor(props);
    if (!placementEditorState) return null;
    const {
        isOpen, onClose, editingPlacement, name, setName, placementKey, setPlacementKey, adSlotId,
        setAdSlotId, viewports, submitting, handleSubmit, toggleViewport,
    } = placementEditorState;

    return (
        <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
            <DialogContent className="max-w-lg p-0 overflow-hidden">
                <DialogHeader className="border-b border-border px-6 py-4 bg-muted/20">
                    <div className="flex items-center gap-2">
                        <Tag className="text-primary" size={20} />
                        <DialogTitle className="text-body-lg font-bold text-foreground">{editingPlacement ? "Edit Ad Placement" : "Create New Ad Placement"}</DialogTitle>
                    </div>
                    <DialogDescription className="sr-only">Configure Google AdSense slot parameters</DialogDescription>
                </DialogHeader>

                <Stack direction="col" gap="md" className="p-6 max-h-[80vh] overflow-y-auto" asChild>
                    <form onSubmit={handleSubmit}>
                        <div>
                            <label className="block text-tiny font-bold uppercase tracking-wider text-foreground-secondary mb-1">Placement Name</label>
                            <input
                                type="text"
                                required
                                placeholder="e.g. Homepage Top Leaderboard"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-body text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                            />
                        </div>

                        <Grid cols={2} gap="sm">
                            <div>
                                <label className="block text-tiny font-bold uppercase tracking-wider text-foreground-secondary mb-1">Placement Key</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="homepage_hero_top"
                                    value={placementKey}
                                    onChange={(e) => setPlacementKey(e.target.value)}
                                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-body font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                />
                            </div>
                            <div>
                                <label className="block text-tiny font-bold uppercase tracking-wider text-foreground-secondary mb-1">AdSense Slot ID</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. 1234567890"
                                    value={adSlotId}
                                    onChange={(e) => setAdSlotId(e.target.value)}
                                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-body font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                />
                            </div>
                        </Grid>

                        {renderPlacementFormat(placementEditorState)}

                        <div>
                            <label className="block text-tiny font-bold uppercase tracking-wider text-foreground-secondary mb-1">Target Viewports</label>
                            <div className="flex items-center gap-4 pt-1">
                                {(["desktop", "tablet", "mobile"] as const).map((vp) => (
                                    <label key={vp} className="flex items-center gap-1.5 text-body font-medium text-foreground-secondary capitalize cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={viewports.includes(vp)}
                                            onChange={() => toggleViewport(vp)}
                                            className="rounded border-input text-primary focus-visible:ring-primary/40"
                                        />
                                        {vp}
                                    </label>
                                ))}
                            </div>
                        </div>

                        {renderPlacementOptions(placementEditorState)}

                        <DialogFooter className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                            <Button type="button" variant="outline" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                variant="primary"
                                disabled={submitting}
                            >
                                {submitting ? "Saving..." : editingPlacement ? "Update Placement" : "Create Placement"}
                            </Button>
                        </DialogFooter>
                    </form>
                </Stack>
            </DialogContent>
        </Dialog>
    );
}
