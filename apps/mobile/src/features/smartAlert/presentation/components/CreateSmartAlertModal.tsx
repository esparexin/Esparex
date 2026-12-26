import { alertPriceRange } from '../../application/mappers/CreateSmartAlertMapper';
import { useState } from 'react';
import { LocationSelectorModal } from '../../../listings/presentation/components/LocationSelectorModal';
import { LocationField } from '../../../postAd/presentation/components/LocationField';
import { View, ScrollView } from 'react-native';
import { AppButton, AppInput, AppModalSheet, useFieldFeedback } from '@esparex/mobile-ui';
import { useCreateSmartAlertModalModel } from './useCreateSmartAlertModalModel';

export function CreateSmartAlertModal(...args: Parameters<typeof useCreateSmartAlertModalModel>) {
  const { visible, onClose, initialAlert, formState, setFormState, saveMutation, handleSubmit } = useCreateSmartAlertModalModel(...args);

  const range = useFieldFeedback(alertPriceRange(formState).error, visible ? initialAlert?.id ?? '' : null);
  const [selecting, setSelecting] = useState(false);
  if (selecting) {
    return (
      <LocationSelectorModal
        visible={visible}
        requirePoint
        selectedLocationId={formState.selectedLocation?.locationId}
        onClose={() => setSelecting(false)}
        onSelectLocation={location => {
          if (location) setFormState(prev => ({
            ...prev, selectedLocation: location,
            location: location.display || location.city || location.name || '',
          }));
        }}
      />
    );
  }
  return (
    <AppModalSheet
      visible={visible}
      onClose={onClose}
      title={initialAlert ? 'Edit Smart Alert' : 'Create Smart Alert'}
    >
      <ScrollView keyboardShouldPersistTaps="handled" pointerEvents={saveMutation.isPending ? 'none' : 'auto'} className="my-4" showsVerticalScrollIndicator={false}>
        <View className="mb-3.5">
          <AppInput
            label="Alert Label *"
            placeholder="e.g. iPhone 13 in Mumbai"
            value={formState.name}
            onChangeText={(text) => setFormState((prev) => ({ ...prev, name: text }))}
            accessibilityLabel="Alert label input"
          />
        </View>

        <View className="mb-3.5">
          <AppInput
            label="Search Keyword"
            placeholder="e.g. OLED TV, Royal Enfield"
            value={formState.keywords}
            onChangeText={(text) => setFormState((prev) => ({ ...prev, keywords: text }))}
            accessibilityLabel="Search keyword input"
          />
        </View>

        <View className="mb-3.5">
          <AppInput
            label="Category"
            placeholder="e.g. Mobile Phones, Electronics"
            value={formState.category}
            onChangeText={(text) => setFormState((prev) => ({ ...prev, category: text }))}
            accessibilityLabel="Category input"
          />
        </View>

        <View className="flex-row justify-between mb-3.5">
          <View className="w-[48%]">
            <AppInput
              label="Min Price (₹)"
              placeholder="Min"
              keyboardType="numeric"
              onBlur={range.input.onBlur}
              value={formState.minPrice}
              onChangeText={(text) => setFormState((prev) => ({ ...prev, minPrice: text }))}
              accessibilityLabel="Minimum price input"
            />
          </View>

          <View className="w-[48%]">
            <AppInput
              label="Max Price (₹)"
              placeholder="Max"
              keyboardType="numeric"
              {...range.input}
              value={formState.maxPrice}
              onChangeText={(text) => setFormState((prev) => ({ ...prev, maxPrice: text }))}
              accessibilityLabel="Maximum price input"
            />
          </View>
        </View>

        <LocationField
          location={formState.selectedLocation}
          locationDisplay={formState.location}
          onPressSelect={() => setSelecting(true)}
        />
      </ScrollView>

      <View className="pt-2 border-t border-border">
        <AppButton
          label={saveMutation.isPending ? 'Saving...' : 'Save Smart Alert'}
          onPress={handleSubmit}
          disabled={saveMutation.isPending}
          loading={saveMutation.isPending}
          accessibilityLabel="Save smart alert"
        />
      </View>
    </AppModalSheet>
  );
}
