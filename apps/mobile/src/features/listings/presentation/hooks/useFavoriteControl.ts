import { useCallback, useMemo } from 'react';
import { useSavedListings } from './useSavedListings';
import { useToggleSaveListing } from './useToggleSaveListing';

// Both marketplace cards and detail actions must wait for a complete saved list.
export function useFavoriteControl(authenticated: boolean) {
  const { data, isError, isFetching, refetch } = useSavedListings(authenticated);
  const { mutate } = useToggleSaveListing();
  const ids = useMemo(() => new Set(data?.map(item => item.id)), [data]);
  const saveStatus = authenticated && (!data || isError)
    ? isFetching ? 'loading' : 'unavailable'
    : undefined;
  const toggleSave = useCallback((change: Parameters<typeof mutate>[0]) => {
    if (saveStatus === 'unavailable') void refetch({ cancelRefetch: false });
    else if (!saveStatus && authenticated) mutate(change);
  }, [authenticated, mutate, refetch, saveStatus]);
  return { ids, toggleSave, saveStatus } as const;
}
