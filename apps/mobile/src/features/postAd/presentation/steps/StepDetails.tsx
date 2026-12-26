import { ScrollView, View, StyleSheet } from 'react-native';
import { PostAdValidator } from '../../application/PostAdValidator';
import { WizardStep } from '../../domain/WizardStep';
import { AppText } from '@esparex/mobile-ui';
import { TitleField } from '../components/TitleField';
import { PriceField } from '../components/PriceField';
import { LocationField } from '../components/LocationField';
import { DescriptionField } from '../components/DescriptionField';
import { LocationSelectorModal } from '../../../listings/presentation/components/LocationSelectorModal';
import { useStepDetails } from './useStepDetails';

/**
 * StepDetails — Step 2 of the Post Ad wizard (Listing Details & Pricing).
 *
 * Responsibilities:
 * - Title input (10–80 chars) with AI Auto-fill
 * - Description input (20–500 chars) with AI Auto-fill
 * - Side-by-side Price input and Mark as Free toggle
 * - Location selector with 🎯 Auto-Detect GPS/network button
 */
export const StepDetails = () => {
    const stepDetailsState = useStepDetails();
    const {
        setTitle, setDescription, setPrice, setIsFree, draft, showLocationModal, setShowLocationModal,
        isDetectingLocation, isGeneratingAi, handleGenerateTitle, handleGenerateDescription,
        handleAutoDetectLocation, handleSelectLocation,
    } = stepDetailsState;

  const validation = PostAdValidator.validate(WizardStep.DETAILS, draft);
  const errorFor = (field: keyof typeof draft) =>
    validation.valid ? undefined : validation.errors.find(issue => issue.field === field)?.message;

  return (
    <ScrollView
      className="flex-1"
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <AppText variant="h3" className="text-foreground font-bold mb-1">
        Listing Details
      </AppText>
      <AppText variant="caption" className="text-foreground-secondary mb-5">
        Provide pricing, title, description, and location for your ad.
      </AppText>

      <View>
        {/* Title with AI Auto-fill */}
        <TitleField
          error={errorFor('title')}
          value={draft.title}
          onChange={setTitle}
          onAiGenerate={handleGenerateTitle}
          isGeneratingAi={isGeneratingAi === 'title'}
        />

        {/* Description with AI Auto-fill */}
        <DescriptionField
          error={errorFor('description')}
          value={draft.description}
          onChange={setDescription}
          onAiGenerate={handleGenerateDescription}
          isGeneratingAi={isGeneratingAi === 'description'}
        />

        {/* Side-by-Side Price & Free Toggle */}
        <PriceField
          error={errorFor('price')}
          value={draft.price}
          isFree={draft.isFree}
          onChange={setPrice}
          onToggleFree={setIsFree}
        />

        {/* Location with Auto-Detect */}
        <LocationField
          location={draft.location}
          locationDisplay={draft.locationDisplay}
          onPressSelect={() => setShowLocationModal(true)}
          onAutoDetect={handleAutoDetectLocation}
          isDetecting={isDetectingLocation}
        />
      </View>

      <LocationSelectorModal
        visible={showLocationModal}
        onClose={() => setShowLocationModal(false)}
        onSelectLocation={handleSelectLocation}
        selectedLocationId={draft.location?.locationId || draft.locationId}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: 16, paddingBottom: 40 },
});
