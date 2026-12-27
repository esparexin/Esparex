"use client";
import { ListingBottomActions } from "./listing-detail/ListingBottomActions";
import { ListingDetailSidebar } from "./listing-detail/ListingDetailSidebar";
import { AdImageCarousel } from "./listing-detail/AdImageCarousel";
import { AdTitlePriceCard } from "./listing-detail/AdTitlePriceCard";
import { ListingDescriptionCard } from "./listing-detail/ListingDescriptionCard";
import { AdPendingStatusCard } from "./listing-detail/AdPendingStatusCard";
import { AdPlacementSlot } from "@/components/common/AdPlacementSlot";
import { getActionBarVariant } from "../../lib/logic/bottomBarActions";
import { useListingView } from './useListingView';

export function renderListingBody(listingViewState: NonNullable<ReturnType<typeof useListingView>>) {
    const {
        navigateTo, navigateBack, ad, categoryLabel, isService, isSparePart, adStatus, revealedPhone,
        phoneMessage, isPhoneLoading, handleRevealPhone, isFavorited, isAuthResolved, isOwner, isPendingOwner,
        isActiveSpotlight, sellerDisplayName, handleEdit, handleMarkSoldClick, handlePromote,
        handleDeleteClick, handleChatWithSeller, handleFavorite, handleShare, handleReport, images,
    } = listingViewState;
    if (!ad) return null;
    return (
        <div className="w-full bg-card">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-4 md:pb-6">
            <div className="flex flex-col lg:grid lg:grid-cols-12 lg:grid-rows-[auto_1fr] gap-4 sm:gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-7 xl:col-span-8 w-full flex flex-col gap-4 sm:gap-6">
                <AdImageCarousel
                  onBack={() => {
                    if (navigateBack && window.history.length > 1) navigateBack();
                    else navigateTo("home");
                  }}
                  images={images}
                  title={ad.title}
                  isFavorited={isFavorited}
                  onFavorite={handleFavorite}
                  onShare={handleShare}
                  showActionButtons={!isOwner}
                />

                {isPendingOwner && <AdPendingStatusCard />}
              </div>

              <div className="contents lg:col-span-5 xl:col-span-4 lg:row-span-2 lg:flex lg:flex-col lg:gap-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-5.5rem)] lg:overflow-y-auto scrollbar-hide">
                <div className="w-full">
                  <AdTitlePriceCard ad={ad} categoryLabel={categoryLabel} />
                </div>
                <div className="order-last w-full">
                  <ListingDetailSidebar
                    ad={ad}
                    navigateTo={navigateTo}
                    sellerDisplayName={sellerDisplayName}
                    isOwner={isOwner}
                    adStatus={adStatus}
                    onChat={handleChatWithSeller}
                    onRevealPhone={handleRevealPhone}
                    isPhoneLoading={isPhoneLoading}
                    revealedPhone={revealedPhone}
                    phoneMessage={phoneMessage}
                    onEdit={handleEdit}
                    onDelete={handleDeleteClick}
                    onMarkSold={handleMarkSoldClick}
                    onPromote={handlePromote}
                    onReport={handleReport}
                  />
                </div>
              </div>

              <div className="lg:col-span-7 xl:col-span-8 w-full flex flex-col gap-4 sm:gap-6">
                <ListingDescriptionCard ad={ad} navigateTo={navigateTo} listingType={isService ? "service" : isSparePart ? "spare_part" : "ad"} />

                {ad.id && <span className="text-caption text-foreground-secondary">Listing ID: #{String(ad.id).slice(-8)}</span>}

                {/* API-driven ad placement — resolves from MonetizationService */}
                <AdPlacementSlot placement="listing_detail_below_description" />
              </div>
            </div>
          </div>

          <ListingBottomActions
            variant={isAuthResolved ? getActionBarVariant(isOwner, adStatus.isSold, ad.status) : "hidden"}
            isSpotlight={isActiveSpotlight}
            onEditClick={handleEdit}
            onDeleteClick={handleDeleteClick}
            onMarkSoldClick={() => handleMarkSoldClick()}
            onPromoteClick={handlePromote}
            onChatClick={handleChatWithSeller}
            onRevealPhone={handleRevealPhone}
            isPhoneLoading={isPhoneLoading}
            revealedPhone={revealedPhone}
            phoneMessage={phoneMessage}
            isChatLocked={adStatus.isChatLocked}
          />
        </div>
    );
}
