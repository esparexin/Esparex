import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { LocationMeta } from '@esparex/contracts';
import { services } from '../../../../bootstrap';
import { usePostAdDraft } from '../../usePostAdDraft';
import { usePostAdAiGeneration } from '../hooks/usePostAdAiGeneration';

export function useStepDetails() {

  const {
    state,
    setTitle,
    setDescription,
    setPrice,
    setIsFree,
    setLocation,
  } = usePostAdDraft();

  const { draft } = state;
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);

  const { generateContent, isGenerating: isGeneratingAi } = usePostAdAiGeneration();

  // AI Title Generation
  const handleGenerateTitle = useCallback(async () => {
    const generated = await generateContent('title', {
      category: draft.categoryName,
      brand: draft.brandName || draft.customBrandName,
      model: draft.modelName || draft.customModelName,
      condition: draft.deviceCondition,
      workingParts: draft.spareParts,
    });
    if (generated) {
      setTitle(generated);
    }
  }, [draft, generateContent, setTitle]);

  // AI Description Generation
  const handleGenerateDescription = useCallback(async () => {
    const generated = await generateContent('description', {
      category: draft.categoryName,
      brand: draft.brandName || draft.customBrandName,
      model: draft.modelName || draft.customModelName,
      condition: draft.deviceCondition,
      workingParts: draft.spareParts,
    });
    if (generated) {
      setDescription(generated);
    }
  }, [draft, generateContent, setDescription]);

  // Auto-Detect Location
  const handleAutoDetectLocation = useCallback(async () => {
    setIsDetectingLocation(true);
    try {
      const loc = await services.locationService.detectLocation();
      if (loc) {
        setLocation(loc);
      } else {
        Alert.alert('Location Detection', 'Could not detect location automatically. Please select manually.');
      }
    } catch {
      Alert.alert('Location Detection', 'Location detection service unavailable. Please select manually.');
    } finally {
      setIsDetectingLocation(false);
    }
  }, [setLocation]);

  const handleSelectLocation = useCallback(
    (loc: LocationMeta | null) => {
      setLocation(loc);
    },
    [setLocation]
  );

    return {
        setTitle, setDescription, setPrice, setIsFree, draft, showLocationModal, setShowLocationModal,
        isDetectingLocation, isGeneratingAi, handleGenerateTitle, handleGenerateDescription,
        handleAutoDetectLocation, handleSelectLocation,
    };
}
