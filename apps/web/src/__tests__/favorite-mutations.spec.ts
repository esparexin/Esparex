// @vitest-environment jsdom
import { act, createElement, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import { AdSchema } from '@esparex/contracts';
import { useListingDetailActions } from '@/hooks/listings/useListingDetailActions';
import { useFavoriteAd } from '@/hooks/listings/useFavoriteAd';
import { queryKeys } from '@/hooks/queries/queryKeys';
import { getSavedAds, saveAd, unsaveAd } from '@/lib/api/user/users';

vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));
vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ status: 'authenticated', user: { id: 'buyer' } }),
  useAuthStatus: () => ({ status: 'authenticated' }),
}));
vi.mock('@/context/AuthModalContext', () => ({ useAuthModal: () => ({ showLogin: vi.fn() }) }));
vi.mock('@/lib/api/user/users', () => ({ getSavedAds: vi.fn(), saveAd: vi.fn(), unsaveAd: vi.fn() }));
vi.mock('@/lib/feedback', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/lib/haptics', () => ({ haptics: { toggle: vi.fn() } }));

it.each([true, false])('serializes favorite taps and allows retry after failure, saved=%s', async saved => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const client = new QueryClient();
  const root = createRoot(document.createElement('div'));
  const original = saved ? [{ id: '42', title: 'Screen' }] : [];
  client.setQueryData(queryKeys.ads.saved(), original);
  const request = vi.mocked(saved ? unsaveAd : saveAd);
  request.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
  let first!: ReturnType<typeof useFavoriteAd>;
  let second!: ReturnType<typeof useFavoriteAd>;
  function Cards() {
    const a = useFavoriteAd('42', saved);
    const b = useFavoriteAd(42, saved);
    useEffect(() => { first = a; second = b; }, [a, b]);
    return null;
  }
  try {
    await act(async () => root.render(createElement(QueryClientProvider, { client }, createElement(Cards))));
    await act(async () => { await Promise.all([first.toggleSave('42'), second.toggleSave(42)]); });
    expect(getSavedAds).not.toHaveBeenCalled();
    expect(request).toHaveBeenCalledTimes(1);
    expect(client.getQueryData(queryKeys.ads.saved())).toEqual(original);
    await act(async () => first.toggleSave('42'));
    expect(request).toHaveBeenCalledTimes(2);
    if (saved) expect(client.getQueryData(queryKeys.ads.saved())).toEqual([]);
  } finally {
    act(() => root.unmount());
    client.clear();
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  }
});

it('shares a single retry between card and detail before allowing any favorite mutation', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const client = new QueryClient();
  const root = createRoot(document.createElement('div'));
  const categoryLabel = 'Mobiles';
  const ad = AdSchema.parse({
    id: '507f1f77bcf86cd799439011', sellerId: '507f1f77bcf86cd799439012', title: 'Display assembly',
    description: 'Replacement screen', category: categoryLabel, price: 800, listingType: 'ad',
    status: 'live', location: { city: 'Hyderabad', state: 'Telangana' }, images: [], createdAt: new Date().toISOString(),
  });
  const read = vi.mocked(getSavedAds).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([ad]);
  let card!: ReturnType<typeof useFavoriteAd>;
  let detail!: ReturnType<typeof useListingDetailActions>;
  function Listing() {
    const action = useFavoriteAd(ad.id);
    const view = useListingDetailActions({
      ad, user: { id: 'buyer', role: 'user', mobile: '', isPhoneVerified: true },
      isAuthResolved: true, isOwner: false, adStatus: { isSold: false }, categoryLabel,
      navigateTo: vi.fn(), refetch: vi.fn(), setSoldOverride: vi.fn(), setShowReportDialog: vi.fn(),
      setShowBoostDialog: vi.fn(), setShowSoldDialog: vi.fn(),
    });
    useEffect(() => {
      card = action;
      detail = view;
    }, [action, view]);
    return null;
  }

  try {
    await client.prefetchQuery({ queryKey: queryKeys.ads.saved(), queryFn: read, retry: false });
    await act(async () => root.render(createElement(QueryClientProvider, { client }, createElement(Listing))));
    expect(read).toHaveBeenCalledTimes(1);
    expect(detail.isFavorited).toBe('unavailable');
    expect(card.isSaved).toBe('unavailable');
    await act(async () => {
      await Promise.all([detail.handleFavorite(), card.toggleSave(ad.id)]);
      await new Promise(resolve => setTimeout(resolve, 0));
    });
    expect(read).toHaveBeenCalledTimes(2);
    expect(saveAd).not.toHaveBeenCalled();
    expect(unsaveAd).not.toHaveBeenCalled();
    expect(card.isSaved).toBe(true);
    expect(detail.isFavorited).toBe(true);
  } finally {
    act(() => root.unmount());
    client.clear();
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  }
});
