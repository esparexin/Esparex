"use client";
import { Plus, Stack, Button } from "@esparex/ui";
import { AdminPageShell } from "@/components/layout/AdminPageShell";
import { GoogleAdsTable } from "@/components/google-ads/GoogleAdsTable";
import { GoogleAdModal } from "@/components/google-ads/GoogleAdModal";
import { useAdPlacements } from './useAdPlacements';
import { usePlacementActions } from './usePlacementActions';
import { renderPlacementList } from './RenderPlacementList';

export default function GoogleAdsPage() {
    const adPlacementsState = useAdPlacements();
    const placementActionsState = usePlacementActions(adPlacementsState);
    const { placements, loading, page, setPage, total, isModalOpen, setIsModalOpen, editingPlacement } = adPlacementsState;
    const { handleCreate, handleEdit, handleSave, handleToggleStatus, handleDelete } = placementActionsState;

    return (
        <AdminPageShell
            title="Google Ads Management"
            description="Centrally configure AdSense slots, target locations, responsive rules, and AdBlock fallback behavior."
            showGlobalSearch={false}
            actions={
                <Button
                    variant="primary"
                    onClick={handleCreate}
                >
                    <Plus size={18} /> Add Placement
                </Button>
            }
        >
            <Stack direction="col" gap="md">
                {/* Master Config & Publisher Banner */}
                {renderPlacementList(adPlacementsState)}

                {/* Placements Data Table */}
                <GoogleAdsTable
                    placements={placements}
                    loading={loading}
                    onEdit={handleEdit}
                    onToggleStatus={handleToggleStatus}
                    onDelete={handleDelete}
                    pagination={{
                        currentPage: page,
                        totalPages: Math.max(1, Math.ceil(total / 10)),
                        totalItems: total,
                        pageSize: 10,
                        onPageChange: setPage,
                    }}
                />

                <GoogleAdModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    onSave={handleSave}
                    editingPlacement={editingPlacement}
                />
            </Stack>
        </AdminPageShell>
    );
}
