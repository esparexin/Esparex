import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { AppIcon } from '@esparex/mobile-ui';
import { base, semantic } from '@esparex/design-tokens';

export interface FavoriteState {
  isSaved?: boolean;
  saveStatus?: 'loading' | 'unavailable';
}

interface FavoriteButtonProps extends FavoriteState {
  title?: string;
  onPress: () => void;
}

export function ListingFavoriteButton({ title, isSaved, saveStatus, onPress }: FavoriteButtonProps) {
  const saved = !saveStatus && Boolean(isSaved);
  const saveLabel = title ? `Save ${title}` : 'Save listing';
  const removeLabel = title ? `Remove ${title} from saved` : 'Remove from saved';
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={saveStatus === 'loading'}
      className="min-h-[44px] min-w-[44px] items-center justify-center"
      accessibilityRole="button"
      accessibilityState={saveStatus ? { busy: saveStatus === 'loading' } : { selected: saved }}
      accessibilityLabel={saveStatus === 'loading' ? 'Loading favorites'
        : saveStatus ? 'Retry loading favorites' : saved ? removeLabel : saveLabel}
    >
      <View className="rounded-full bg-card p-2">
        <AppIcon name={saveStatus ? 'RefreshCw' : 'Heart'} size={18}
          color={saved ? semantic.light.destructive : base.slate[600]} />
      </View>
    </TouchableOpacity>
  );
}
