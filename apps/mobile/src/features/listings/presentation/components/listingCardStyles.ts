import { StyleSheet } from 'react-native';
import { Listing } from '../../domain/Listing';

import type { FavoriteState } from './ListingFavoriteButton';

export interface ListingCardProps extends FavoriteState {
  listing: Listing;
  expired?: boolean;
  navigationDisabled?: boolean;
  onPress: (id: string) => void;
  onToggleSave?: (id: string) => void;
}

/** Shared thumbnail dimensions (audit C2): single owner, also used by ListingSkeleton. */
export const listingThumbnailStyle = { width: '100%', height: 130 } as const;

export const styles = StyleSheet.create({
  price: { fontVariant: ['tabular-nums'] },
  thumbnailContainer: listingThumbnailStyle,
});
