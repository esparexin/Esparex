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
        navigateTo, ad, categoryLabel, viewCount, isService, isSparePart, adStatus, revealedPhone,
        phoneMessage, isPhoneLoading, handleRevealPhone, isFavorited, isOwner, isPendingOwner,
        isActiveSpotlight, sellerDisplayName, handleEdit, handleMarkSoldClick, handlePromote,
        handleDeleteClick, handleChatWithSeller, handleFavorite, handleShare, handleReport, images,
    } = listingViewState;
    if (!ad) return null;
    return (
        <div className="w-full bg-card">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 md:py-6">
            <div className="flex flex-col lg:grid lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-8 items-start">
              {/* Left Column: Gallery, Description & Ad Placement stacked */}
              <div className="lg:col-span-7 xl:col-span-8 w-full flex flex-col gap-4 sm:gap-6">
                <AdImageCarousel
                  images={images}
                  title={ad.title}
                  isFavorited={isFavorited}
                  onFavorite={handleFavorite}
                  onShare={handleShare}
                  showActionButtons={!isOwner}
                />

                {isPendingOwner && <AdPendingStatusCard />}

                {/* Mobile-first Title & Price placement (rendered right below images on mobile) */}
                <div className="block lg:hidden">
                  <AdTitlePriceCard
                    ad={ad}
                    categoryLabel={categoryLabel}
                    viewCount={viewCount}
                    variant="mobile"
                  />
                </div>

                <ListingDescriptionCard ad={ad} navigateTo={navigateTo} listingType={isService ? "service" : isSparePart ? "spare_part" : "ad"} />

                {/* API-driven ad placement — resolves from MonetizationService */}
                <AdPlacementSlot placement="listing_detail_below_description" />
              </div>

              {/* Right Column: Title, Price, Seller, Safety Tips, Actions (Sticky) */}
              <div className="lg:col-span-5 xl:col-span-4 w-full lg:sticky lg:top-20 self-start max-h-[calc(100vh-5.5rem)] overflow-y-auto scrollbar-hide">
                <ListingDetailSidebar
                  ad={ad}
                  categoryLabel={categoryLabel}
                  viewCount={viewCount}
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
          </div>

          <ListingBottomActions
            variant={getActionBarVariant(isOwner, adStatus.isSold, ad.status)}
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
