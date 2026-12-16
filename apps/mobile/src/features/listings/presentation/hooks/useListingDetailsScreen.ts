import { useState, useCallback, useEffect, useRef } from 'react';
import { ScrollView } from 'react-native';
import { useRoute, RouteProp } from '@react-navigation/native';
import { MainStackParamList, ROUTES } from '../../../../navigation/routes';
import { useAuth } from '../../../../providers/AuthProvider';
import { useListingDetails } from './useListingDetails';
import { useToggleSaveListing } from './useToggleSaveListing';
import { useSavedListings } from './useSavedListings';
import { useProfile } from '../../../user/presentation/hooks/useProfile';
import { useListingActions } from './useListingActions';
import { services } from '../../../../bootstrap';

type ListingDetailsRouteProp = RouteProp<MainStackParamList, typeof ROUTES.LISTING_DETAILS>;

export function useListingDetailsScreen() {

  const route = useRoute<ListingDetailsRouteProp>();
  const [showReportModal, setShowReportModal] = useState(false);
  const { status: authStatus } = useAuth();
  const { id } = route.params;

  const scrollViewRef = useRef<ScrollView>(null);
  const tabSectionY = useRef<number>(0);
  const recordTabOffset = (offset: number) => { tabSectionY.current = offset; };

  const handleTabChange = useCallback(() => {
    if (tabSectionY.current > 0) {
      scrollViewRef.current?.scrollTo({
        y: Math.max(0, tabSectionY.current - 12),
        animated: true,
      });
    }
  }, []);

  const { data: listing, isLoading, error } = useListingDetails(id);
  const { mutate: toggleSave } = useToggleSaveListing();
  const { data: savedListings } = useSavedListings(authStatus === 'authenticated');
  const { data: userProfile } = useProfile(authStatus === 'authenticated');

  const isSaved = (savedListings || []).some((item) => String(item.id) === String(id));
  const isOwner =
    authStatus === 'authenticated' &&
    Boolean(userProfile?.id && String(userProfile.id) === String(listing?.seller.id));

  // View tracking: increment view count once when viewed by a non-owner
  useEffect(() => {
    if (id && listing && !isOwner) {
      services.listingService.incrementListingView(id).catch(() => {
        // Non-blocking telemetry
      });
    }
  }, [id, isOwner, listing]);

  const {
    handleToggleFavorite,
    handleShare,
    handleReportPress,
    actions,
  } = useListingActions({
    id,
    listing,
    isSaved,
    isOwner,
    authStatus,
    toggleSave,
    onOpenReportModal: () => setShowReportModal(true),
  });

    return {
        showReportModal, setShowReportModal, scrollViewRef, recordTabOffset, handleTabChange, listing,
        isLoading, error, isSaved, handleToggleFavorite, handleShare, handleReportPress, actions,
    };
}
