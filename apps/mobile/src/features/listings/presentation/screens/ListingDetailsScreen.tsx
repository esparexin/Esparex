import { View, ScrollView, ActivityIndicator } from 'react-native';
import { AppText, Center, Screen } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';
import { ImageCarousel } from '../components/details/ImageCarousel';
import { PriceSection } from '../components/details/PriceSection';
import { SellerSection } from '../components/details/SellerSection';
import { ListingContentTabs } from '../components/details/ListingContentTabs';
import { SafetyTipsSection } from '../components/details/SafetyTipsSection';
import { ReportAdModal } from '../components/details/ReportAdModal';
import { ActionBar } from '../components/details/ActionBar';
import { useListingDetailsScreen } from '../hooks/useListingDetailsScreen';

export const ListingDetailsScreen = () => {
    const listingDetailsScreenState = useListingDetailsScreen();
    const {
        showReportModal, setShowReportModal, scrollViewRef, recordTabOffset, handleTabChange, listing,
        isLoading, error, isSaved, saveStatus, handleToggleFavorite, handleShare, handleReportPress, actions,
    } = listingDetailsScreenState;

  if (isLoading) {
    return (
      <Screen className="flex-1 bg-background">
        <Center className="flex-1">
          <ActivityIndicator size="large" color={base.brand[500]} />
        </Center>
      </Screen>
    );
  }

  if (error || !listing) {
    return (
      <Screen className="flex-1 bg-background">
        <Center className="flex-1 px-4">
          <AppText variant="h3" className="text-destructive mb-2">
            Error loading listing
          </AppText>
          <AppText variant="body" className="text-foreground-secondary text-center">
            {error ? error.message : 'Listing not found'}
          </AppText>
        </Center>
      </Screen>
    );
  }

  const imageUrls = listing.images ? listing.images.map((img) => img.url) : [];

  return (
    <Screen className="flex-1 bg-background">
      <ScrollView
        ref={scrollViewRef}
        className="flex-1"
        showsVerticalScrollIndicator={false}
      >
        <ImageCarousel
          images={imageUrls}
          isSaved={isSaved}
          saveStatus={saveStatus}
          onToggleSave={handleToggleFavorite}
          onShare={handleShare}
        />

        <PriceSection
          title={listing.title}
          price={listing.price}
          location={listing.location}
          condition={listing.condition}
          category={listing.category}
        />

        <View
          onLayout={(e) => {
            recordTabOffset(e.nativeEvent.layout.y);
          }}
        >
          <ListingContentTabs
            description={listing.description}
            spareParts={listing.spareParts}
            locationId={listing.location?.locationId}
            listingCategoryId={listing.categoryId}
            onTabChange={handleTabChange}
          />
        </View>

        <SellerSection seller={listing.seller} />

        <SafetyTipsSection
          adId={listing.id}
          onReportPress={handleReportPress}
        />

        <View className="h-24" />
      </ScrollView>

      <View className="absolute bottom-0 w-full">
        <ActionBar actions={actions} />
      </View>

      <ReportAdModal
        visible={showReportModal}
        adId={listing.id}
        adTitle={listing.title}
        onClose={() => setShowReportModal(false)}
      />
    </Screen>
  );
}
