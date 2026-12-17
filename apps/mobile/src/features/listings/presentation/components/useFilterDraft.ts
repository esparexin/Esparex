import { useState } from 'react';
import { ListingQueryParams } from '@esparex/contracts';

export interface FilterModalProps {
  visible: boolean;
  initialFilters: ListingQueryParams;
  onClose: () => void;
  onApply: (filters: ListingQueryParams) => void;
  onReset: () => void;
}

export function useFilterDraft({
  visible,
  initialFilters,
  onClose,
  onApply,
  onReset,
}: FilterModalProps) {

  const [sortBy, setSortBy] = useState<ListingQueryParams['sortBy']>(initialFilters.sortBy);
  const [condition, setCondition] = useState<string | undefined>(
    initialFilters.deviceCondition || initialFilters.condition
  );
  const [minPrice, setMinPrice] = useState<string>(
    initialFilters.minPrice !== undefined ? String(initialFilters.minPrice) : ''
  );
  const [maxPrice, setMaxPrice] = useState<string>(
    initialFilters.maxPrice !== undefined ? String(initialFilters.maxPrice) : ''
  );

  const handleApply = () => {
    const minVal = minPrice ? Number(minPrice) : undefined;
    const maxVal = maxPrice ? Number(maxPrice) : undefined;
    const devCond = (condition === 'power_on' || condition === 'power_off') ? condition : undefined;

    onApply({
      ...initialFilters,
      sortBy,
      condition,
      deviceCondition: devCond,
      minPrice: minVal,
      maxPrice: maxVal,
      page: 1, // Explicitly reset pagination to page 1 on filter change
    });
    onClose();
  };

  const handleResetInternal = () => {
    setSortBy(undefined);
    setCondition(undefined);
    setMinPrice('');
    setMaxPrice('');
    onReset();
    onClose();
  };

    return {
        visible, onClose, sortBy, setSortBy, condition, setCondition, minPrice, setMinPrice, maxPrice,
        setMaxPrice, handleApply, handleResetInternal,
    };
}
