import { View, ScrollView } from 'react-native';
import { AppButton, AppInput, AppModalSheet } from '@esparex/mobile-ui';
import { useCreateSmartAlertModalModel } from './useCreateSmartAlertModalModel';

export function CreateSmartAlertModal(...args: Parameters<typeof useCreateSmartAlertModalModel>) {
    const createSmartAlertModalModelState = useCreateSmartAlertModalModel(...args);
    const { visible, onClose, initialAlert, formState, setFormState, createMutation, handleSubmit } = createSmartAlertModalModelState;

  return (
    <AppModalSheet
      visible={visible}
      onClose={onClose}
      title={initialAlert ? 'Edit Smart Alert' : 'Create Smart Alert'}
    >
      <ScrollView className="my-4" showsVerticalScrollIndicator={false}>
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
              value={formState.maxPrice}
              onChangeText={(text) => setFormState((prev) => ({ ...prev, maxPrice: text }))}
              accessibilityLabel="Maximum price input"
            />
          </View>
        </View>

        <View className="mb-3.5">
          <AppInput
            label="Location / City"
            placeholder="e.g. Mumbai, New Delhi"
            value={formState.location}
            onChangeText={(text) => setFormState((prev) => ({ ...prev, location: text }))}
            accessibilityLabel="Location input"
          />
        </View>
      </ScrollView>

      <View className="pt-2 border-t border-border">
        <AppButton
          label={createMutation.isPending ? 'Saving...' : 'Save Smart Alert'}
          onPress={handleSubmit}
          disabled={createMutation.isPending}
          loading={createMutation.isPending}
          accessibilityLabel="Save smart alert"
        />
      </View>
    </AppModalSheet>
  );
}
