import React from 'react';
import { Alert, View, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { AppButton, AppText, Center } from '@esparex/mobile-ui';
import type { IconName } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';
import { usePostAdDraft } from '../../usePostAdDraft';
import { useCategories } from '../hooks/useCategories';
import { useCategoryDependents } from '../hooks/useCategoryDependents';
import { CategoryCard } from '../components/CategoryCard';
import { BrandModelSection } from '../components/BrandModelSection';
import { DeviceConditionSection } from '../components/DeviceConditionSection';
import { SparePartsSection } from '../components/SparePartsSection';

function confirmReset(needed: boolean, message: string, change: () => void) {
  if (!needed) return change();
  Alert.alert('Change selection?', message, [
    { text: 'Cancel', style: 'cancel' }, { text: 'Change', onPress: change },
  ]);
}

export const StepCategory = () => {
  const {
    state,
    setCategory, setScreenSize,
    setBrand,
    setModel,
    setDeviceCondition,
    setSpareParts,
  } = usePostAdDraft();

  const { categories, error, refetch, isLoading: isLoadingCategories } = useCategories();
  const { draft } = state;
  const selectedCategoryId = draft.categoryId;
  const selectedBrandId = draft.brandId;
  const selectedSpareParts = draft.spareParts || [];

  const {
    sizes, failed, retry, brands,
    models,
    spareParts,
    isLoadingBrands,
    isLoadingModels,
  } = useCategoryDependents(selectedCategoryId, selectedBrandId, draft.hasScreenSizes);

  const toggleSparePart = (partId: string) => {
    if (selectedSpareParts.includes(partId)) {
      setSpareParts(selectedSpareParts.filter((id) => id !== partId));
    } else {
      setSpareParts([...selectedSpareParts, partId]);
    }
  };

  if (error) return <AppButton label="Retry loading categories" onPress={refetch} />;
  if (isLoadingCategories) {
    return (
      <Center className="flex-1">
        <ActivityIndicator size="large" color={base.brand[600]} />
      </Center>
    );
  }

  return (
    <ScrollView
      className="flex-1"
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* 1. Category Selection */}
      <AppText variant="h3" className="text-foreground font-bold mb-1">
        Select Category
      </AppText>
      <AppText variant="caption" className="text-foreground-secondary mb-4">
        Choose the device category you want to post.
      </AppText>

      {/* 4-column compact category icon grid */}
      <View
        className="flex-row flex-wrap justify-between mb-5"
        accessibilityRole="radiogroup"
        accessibilityLabel="Category selection"
      >
        {categories.map((category) => (
          <CategoryCard
            key={category.id}
            title={category.name}
            icon={category.icon as IconName | undefined}
            selected={category.id === selectedCategoryId}
            onPress={() => {
              if (category.id === selectedCategoryId) return;
              confirmReset(Boolean(selectedBrandId || draft.customBrandName || draft.screenSize ||
                draft.deviceCondition || selectedSpareParts.length), 'This clears the device details and parts.',
                () => setCategory(category.id, category.name, category.hasScreenSizes));
            }}
          />
        ))}
      </View>

      {failed ? <AppButton label="Retry loading device options" onPress={retry} /> : selectedCategoryId && (
        <>
          <BrandModelSection
            brands={brands}
            models={models}
            selectedBrandId={selectedBrandId}
            selectedBrandName={draft.brandName}
            selectedModelId={draft.modelId}
            selectedModelName={draft.modelName}
            customBrandName={draft.customBrandName}
            customModelName={draft.customModelName}
            isLoadingBrands={isLoadingBrands}
            isLoadingModels={isLoadingModels}
            onSelectBrand={brand => {
              if (brand.brandId === selectedBrandId && brand.customBrandName === draft.customBrandName) return;
              confirmReset(Boolean(draft.modelId || draft.customModelName), 'This clears the model.', () => setBrand(brand));
            }}
            onSelectModel={setModel}
          />

          {sizes.length > 0 && (
            <View className="mb-4 gap-2">
              <AppText variant="body">Screen size (required)</AppText>
              <View accessibilityRole="radiogroup" accessibilityLabel="Screen size" className="flex-row flex-wrap gap-2">
                {sizes.map(size => (
                  <AppButton key={size} label={size} accessibilityRole="radio"
                    accessibilityState={{ checked: size === draft.screenSize }}
                    variant={size === draft.screenSize ? 'primary' : 'outline'}
                    onPress={() => setScreenSize(size)} />
                ))}
              </View>
            </View>
          )}
          <DeviceConditionSection
            selectedCondition={draft.deviceCondition}
            onSelectCondition={setDeviceCondition}
          />

          <SparePartsSection
            spareParts={spareParts}
            selectedSpareParts={selectedSpareParts}
            onToggleSparePart={toggleSparePart}
          />
        </>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: { padding: 16, paddingBottom: 40 },
});
