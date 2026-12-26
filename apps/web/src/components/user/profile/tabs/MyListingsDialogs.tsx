import { ConfirmationDialog } from "@esparex/ui";
import { DeleteListingDialog } from "../../shared/DeleteListingDialog";
import { MarkAsSoldDialog } from "@/components/user/shared/MarkAsSoldDialog";
import { BoostPlanDialog } from "@/components/user/BoostPlanDialog";
import { type MyListingsDialogsProps } from './listingDialogsProps';

export { type MyListingsDialogsProps } from './listingDialogsProps';
export function MyListingsDialogs({
  pending,
  adToDelete,
  isDeleteAdOpen,
  setIsDeleteAdOpen,
  confirmDeleteAd,
  adToDeactivate,
  isDeactivateOpen,
  setIsDeactivateOpen,
  confirmDeactivate,
  adToActivate,
  isActivateOpen,
  setIsActivateOpen,
  confirmActivate,
  isSoldOpen,
  setIsSoldOpen,
  soldReason,
  setSoldReason,
  isSelling,
  confirmSold,
  isSparesSoldOpen,
  setIsSparesSoldOpen,
  sparesSoldReason,
  setSparesSoldReason,
  isSpareSelling,
  confirmSoldSpare,
  boostAd,
  isBoostOpen,
  setIsBoostOpen,
  onBoostPlanPurchased,
}: MyListingsDialogsProps) {
  return (
    <>
      <DeleteListingDialog open={isDeleteAdOpen} title={adToDelete?.title} status={adToDelete?.status} pending={pending}
        onCancel={() => setIsDeleteAdOpen(false)} onConfirm={confirmDeleteAd} />
      <ConfirmationDialog open={isDeactivateOpen} title="Deactivate listing?"
        description={<><strong>{adToDeactivate?.title}</strong> will be hidden from buyers. You can reactivate it later.</>}
        confirmLabel="Deactivate" pendingLabel="Deactivating…" pending={pending}
        onCancel={() => setIsDeactivateOpen(false)} onConfirm={confirmDeactivate} />
      <ConfirmationDialog open={isActivateOpen} title="Reactivate listing?"
        description={<><strong>{adToActivate?.title}</strong> will be visible to buyers again.</>}
        confirmLabel="Reactivate" pendingLabel="Reactivating…" pending={pending}
        onCancel={() => setIsActivateOpen(false)} onConfirm={confirmActivate} />

      <MarkAsSoldDialog
        open={isSoldOpen}
        onOpenChange={setIsSoldOpen}
        description="How was this ad sold?"
        inputName="soldReason"
        selectedReason={soldReason}
        onReasonChange={setSoldReason}
        isSubmitting={isSelling}
        onConfirm={confirmSold}
      />

      <MarkAsSoldDialog
        open={isSparesSoldOpen}
        onOpenChange={setIsSparesSoldOpen}
        description="How was this spare part sold?"
        inputName="sparesSoldReason"
        selectedReason={sparesSoldReason}
        onReasonChange={setSparesSoldReason}
        isSubmitting={isSpareSelling}
        onConfirm={confirmSoldSpare}
      />

      {boostAd && (
        <BoostPlanDialog
          open={isBoostOpen}
          onOpenChange={setIsBoostOpen}
          adId={boostAd.id}
          adTitle={boostAd.title}
          isSpotlight={Boolean(boostAd.isSpotlight)}
          isBoosted={Boolean(boostAd.isBoosted)}
          adExpiresAt={boostAd.expiresAt}
          onPlanPurchased={onBoostPlanPurchased}
        />
      )}
    </>
  );
}
