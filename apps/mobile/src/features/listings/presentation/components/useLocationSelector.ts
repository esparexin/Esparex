import { scheduleSearch } from "@esparex/shared";
import { useState, useEffect, useCallback } from 'react';
import { LocationMeta } from '@esparex/contracts';
import { services } from '../../../../bootstrap';

export interface LocationSelectorModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectLocation: (location: LocationMeta | null) => void;
  selectedLocationId?: string;
}

export function useLocationSelector({
  visible,
  onClose,
  onSelectLocation,
  selectedLocationId,
}: LocationSelectorModalProps) {

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<LocationMeta[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      setErrorMessage(null);
    } else {
      setIsSearching(true);
      setErrorMessage(null);
    }
  };

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!visible || trimmed.length < 2) return;

    return scheduleSearch(async signal => {
      try {
        const results = await services.locationService.searchLocations(trimmed);
        if (!signal.aborted) setSearchResults(results);
      } catch {
        if (signal.aborted) return;
        setErrorMessage('Failed to search locations. Please try again.');
        setSearchResults([]);
      } finally {
        if (!signal.aborted) setIsSearching(false);
      }
    }, 350);
  }, [searchQuery, visible]);

  const handleDetectLocation = useCallback(async () => {
    setIsDetecting(true);
    setErrorMessage(null);
    try {
      const location = await services.locationService.detectLocation();
      if (location) {
        onSelectLocation(location);
        onClose();
      } else {
        setErrorMessage('Could not detect location. Please search manually.');
      }
    } catch {
      setErrorMessage('Location detection unavailable. Please search manually.');
    } finally {
      setIsDetecting(false);
    }
  }, [onSelectLocation, onClose]);

  const handleSelectAllIndia = useCallback(() => {
    onSelectLocation(null);
    onClose();
  }, [onSelectLocation, onClose]);

  const handleSelectResult = useCallback((item: LocationMeta) => {
    onSelectLocation(item);
    onClose();
  }, [onSelectLocation, onClose]);

    return {
        visible, onClose, selectedLocationId, searchQuery, searchResults, isSearching, isDetecting,
        errorMessage, handleSearchChange, handleDetectLocation, handleSelectAllIndia,
        handleSelectResult,
    };
}
