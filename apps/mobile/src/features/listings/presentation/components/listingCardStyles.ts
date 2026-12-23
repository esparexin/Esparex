import { StyleSheet } from 'react-native';
import { Listing } from '../../domain/Listing';

export interface ListingCardProps {
  listing: Listing;
  onPress: (id: string) => void;
  isSaved?: boolean;
  onToggleSave?: (id: string) => void;
}

/** Shared thumbnail dimensions (audit C2): single owner, also used by ListingSkeleton. */
export const listingThumbnailStyle = { width: '100%', height: 130 } as const;

export const styles = StyleSheet.create({
  price: { fontVariant: ['tabular-nums'] },
  thumbnailContainer: listingThumbnailStyle,
});
