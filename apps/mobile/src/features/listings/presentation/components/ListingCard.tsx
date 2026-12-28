import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { AppText, Card, AppIcon } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';
import { ListingFavoriteButton } from './ListingFavoriteButton';
import { type ListingCardProps, styles } from './listingCardStyles';

export { listingThumbnailStyle } from './listingCardStyles';
export const ListingCard = React.memo<ListingCardProps>(({ listing, onPress, isSaved, saveStatus, onToggleSave, expired = false, navigationDisabled = false }) => {
  const disabled = expired || navigationDisabled;
  const primaryImage = listing.images.find((img) => img.isPrimary)?.url || listing.images[0]?.url;

  const condition = listing.condition && (listing.condition === 'power_on' ? 'Power On' : 'Power Off');
  const overlay = expired ? 'Expired' : listing.isSpotlight && 'Spotlight';
  const label = [
    listing.title, listing.price.formatted, condition, listing.location?.display,
    overlay, listing.seller.isVerified && 'Verified seller',
  ].filter(Boolean).join(', ');

  return (
    <View className="flex-1 max-w-[48.5%] mb-3">
      <TouchableOpacity
        disabled={disabled}
        accessibilityState={{ disabled }}
        onPress={disabled ? undefined : () => onPress(listing.id)}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <Card padded={false} className={`overflow-hidden rounded-2xl border ${overlay && !expired ? 'border-warning' : 'border-border'}`}>
          {/* Media Thumbnail */}
          <View style={styles.thumbnailContainer} className="w-full bg-muted relative overflow-hidden">
            {primaryImage ? (
              <Image
                source={{ uri: primaryImage }}
                style={StyleSheet.absoluteFillObject}
                contentFit="contain"
                cachePolicy="memory-disk"
                accessibilityLabel={`Photo of ${listing.title}`}
              />
            ) : (
              <View style={StyleSheet.absoluteFillObject} className="items-center justify-center bg-muted">
                <AppIcon name="Image" size={28} color={base.slate[400]} />
              </View>
            )}

            {overlay && (
              <View className="absolute bottom-2 left-2 right-2 items-start">
                <AppText variant="tiny" className={`text-foreground px-2 py-0.5 rounded font-bold ${expired ? 'bg-card' : 'bg-warning'}`}>
                  {overlay}
                </AppText>
              </View>
            )}
          </View>

          {/* Card Body */}
          <View className="px-2.5 py-3">
            {/* Price & Condition Row */}
            <View className="flex-row flex-wrap items-center justify-between">
              <AppText variant="body-lg" className="text-success-dark font-bold" style={styles.price}>
                {listing.price.formatted}
              </AppText>

              {listing.seller.isVerified && (
                <AppIcon name="CheckCircle2" size={16} color={base.brand[700]} />
              )}
              {listing.condition && (
                <View
                  className={`flex-row items-center px-1.5 py-0.5 rounded border ${
                    listing.condition === 'power_on'
                      ? 'bg-success/10 border-success/30'
                      : 'bg-destructive/10 border-destructive/30'
                  }`}
                  accessibilityLabel={`Device condition: ${condition}`}
                >
                  <AppIcon
                    name={listing.condition === 'power_on' ? 'Zap' : 'Power'}
                    size={10}
                    color={listing.condition === 'power_on' ? base.success : base.error}
                  />
                  <AppText
                    variant="caption"
                    className={`ml-1 text-tiny font-bold ${
                      listing.condition === 'power_on'
                        ? 'text-success-dark'
                        : 'text-destructive'
                    }`}
                  >
                    {listing.condition === 'power_on' ? 'ON' : 'OFF'}
                  </AppText>
                </View>
              )}
            </View>

            {/* Title (2 lines) */}
            <AppText
              variant="body"
              className="text-foreground font-medium mt-1"
              numberOfLines={2}
            >
              {listing.title}
            </AppText>

            {/* Location */}
            {listing.location?.display && (
              <View className="flex-row items-center mt-1.5">
                <AppIcon name="MapPin" size={11} color={base.slate[500]} />
                <AppText
                  variant="caption"
                  className="text-foreground-secondary ml-1 flex-1"
                  numberOfLines={1}
                >
                  {listing.location.display}
                </AppText>
              </View>
            )}
          </View>
        </Card>
      </TouchableOpacity>
      {onToggleSave && (
        <View className="absolute top-0 right-0">
          <ListingFavoriteButton title={listing.title} isSaved={isSaved} saveStatus={saveStatus}
            onPress={() => onToggleSave(listing.id)} />
        </View>
      )}
    </View>
  );
});

ListingCard.displayName = 'ListingCard';
