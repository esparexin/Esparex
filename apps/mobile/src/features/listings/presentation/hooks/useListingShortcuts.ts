import { useCallback } from 'react';
import { Share } from 'react-native';
import { navigate } from '../../../../navigation/navigationRef';
import { ROUTES } from '../../../../navigation/routes';
import { Listing } from '../../domain/Listing';

interface UseListingActionsParams {
  id: string;
  listing?: Listing | null;
  isSaved: boolean;
  isOwner: boolean;
  authStatus: string;
  toggleSave: (params: { adId: string; isSaved: boolean }) => void;
  onOpenReportModal: () => void;
}

export function useListingShortcuts({
  id,
  listing,
  isSaved,
  isOwner,
  authStatus,
  toggleSave,
  onOpenReportModal,
}: UseListingActionsParams) {

  const handleToggleFavorite = useCallback(() => {
    if (authStatus !== 'authenticated') {
      navigate(ROUTES.AUTH_STACK);
      return;
    }
    toggleSave({ adId: id, isSaved });
  }, [authStatus, id, isSaved, toggleSave]);

  const handleShare = useCallback(async () => {
    if (!listing) return;
    try {
      await Share.share({
        title: listing.title,
        message: `Check out ${listing.title} on Esparex: ${listing.price.formatted}`,
      });
    } catch {
      // ignore
    }
  }, [listing]);

  const handleEditPress = useCallback(() => {
    navigate(ROUTES.MAIN_STACK, {
      screen: ROUTES.MAIN_TABS,
      params: {
        screen: ROUTES.PROFILE_TAB,
        params: {
          screen: ROUTES.EDIT_LISTING,
          params: { id },
        },
      },
    });
  }, [id]);

    return {
        id, listing, isOwner, authStatus, onOpenReportModal, handleToggleFavorite, handleShare,
        handleEditPress,
    };
}
