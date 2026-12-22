import React from 'react';
import { View, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { AppText, AppInput, AppIcon, AppModalSheet } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';
import { PopularMetrosChips } from './PopularMetrosChips';
import { type LocationSelectorModalProps, useLocationSelector } from './useLocationSelector';

export const LocationSelectorModal: React.FC<LocationSelectorModalProps & { requirePoint?: boolean }> = ({ requirePoint, ...props }) => {
    const locationSelectorState = useLocationSelector(props);
    const {
        visible, onClose, selectedLocationId, searchQuery, searchResults, isSearching, isDetecting,
        errorMessage, handleSearchChange, handleDetectLocation, handleSelectAllIndia,
        handleSelectResult,
    } = locationSelectorState;

  return (
    <AppModalSheet visible={visible} onClose={onClose} title="Select Location">
      <View className="my-4">
            <AppInput placeholder="Search city, area or state…" value={searchQuery} onChangeText={handleSearchChange} autoCapitalize="none" autoCorrect={false} accessibilityLabel="Location search input" />
          </View>

          {errorMessage && (
            <View className="mb-3 px-3 py-2 bg-destructive/10 rounded-xl border border-destructive/30">
              <AppText variant="caption" className="text-destructive-dark font-medium">{errorMessage}</AppText>
            </View>
          )}

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {!requirePoint && <TouchableOpacity
              onPress={handleSelectAllIndia}
              className={`flex-row items-center p-3.5 rounded-xl mb-2 border ${!selectedLocationId ? 'bg-brand-50 dark:bg-brand-950/40 border-brand-300 dark:border-brand-700' : 'bg-muted border-border'}`}
              accessibilityRole="button"
              accessibilityLabel="Select All India"
            >
              <View className="w-9 h-9 rounded-full bg-brand-100 dark:bg-brand-900/50 items-center justify-center mr-3">
                <AppIcon name="MapPin" size={18} color={base.brand[600]} />
              </View>
              <View className="flex-1">
                <AppText variant="body" className="font-semibold text-foreground">All India</AppText>
                <AppText variant="caption" className="text-foreground-secondary">Show listings from everywhere across India</AppText>
              </View>
              {!selectedLocationId && <AppIcon name="CheckCircle2" size={18} color={base.brand[600]} />}
            </TouchableOpacity>}

            <TouchableOpacity
              onPress={handleDetectLocation}
              disabled={isDetecting}
              className="flex-row items-center p-3.5 rounded-xl mb-4 bg-muted border border-border"
              accessibilityRole="button"
              accessibilityLabel="Detect my location via network"
            >
              <View className="w-9 h-9 rounded-full bg-brand-50 dark:bg-brand-900/50 items-center justify-center mr-3">
                {isDetecting ? <ActivityIndicator size="small" color={base.brand[600]} /> : <AppIcon name="Globe" size={18} color={base.brand[600]} />}
              </View>
              <View className="flex-1">
                <AppText variant="body" className="font-semibold text-foreground">Detect my location</AppText>
                <AppText variant="caption" className="text-foreground-secondary">Detects your approximate city via network IP</AppText>
              </View>
            </TouchableOpacity>

            {!requirePoint && searchQuery.trim().length === 0 && (
              <PopularMetrosChips selectedLocationId={selectedLocationId} onSelect={handleSelectResult} />
            )}

            {isSearching && (
              <View className="py-6 items-center justify-center">
                <ActivityIndicator size="small" color={base.brand[500]} />
                <AppText variant="caption" className="text-foreground-subtle mt-2">Searching locations…</AppText>
              </View>
            )}

            {!isSearching && searchResults.length > 0 && (
              <View className="mb-4">
                <AppText variant="caption" className="text-foreground-subtle uppercase font-semibold tracking-wider mb-2 px-1">Search Results</AppText>
                {searchResults.map((item) => {
                  const itemId = item.locationId || (item as { _id?: string })._id || item.name;
                  const isSelected = selectedLocationId === itemId;
                  const label = item.display || [item.city || item.name, item.state].filter(Boolean).join(', ');

                  return (
                    <TouchableOpacity
                      key={itemId || label}
                      onPress={() => handleSelectResult(item)}
                      className={`flex-row items-center p-3 rounded-xl mb-1.5 border ${isSelected ? 'bg-brand-50 dark:bg-brand-950/40 border-brand-300 dark:border-brand-700' : 'bg-muted border-border'}`}
                      accessibilityRole="button"
                      accessibilityLabel={`Select location ${label}`}
                    >
                      <AppIcon name="MapPin" size={16} color={isSelected ? base.brand[600] : base.slate[400]} />
                      <AppText variant="body" className="font-medium text-foreground ml-2.5 flex-1">{label}</AppText>
                      {isSelected && <AppIcon name="CheckCircle2" size={16} color={base.brand[600]} />}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {!isSearching && searchQuery.trim().length >= 2 && searchResults.length === 0 && (
              <View className="py-6 items-center">
                <AppText variant="body" className="text-foreground-secondary text-center">
                  No matching locations found for &ldquo;{searchQuery}&rdquo;.
                </AppText>
              </View>
            )}
          </ScrollView>
    </AppModalSheet>
  );
}
