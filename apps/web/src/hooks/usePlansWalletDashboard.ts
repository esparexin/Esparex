import { useQuery, useQueryClient } from '@tanstack/react-query';
import { plansWalletV1Schema, type PlansWalletV1DTO } from '@esparex/contracts';
import { apiClient } from '@/lib/api/client';
import { useAuth } from '@/context/AuthContext';

const PLANS_WALLET_QUERY_KEYS = {
  all: ['plans-wallet'] as const,
  dashboard: (userId?: string) => [...PLANS_WALLET_QUERY_KEYS.all, 'dashboard', userId || 'me'] as const,
};

async function fetchPlansWalletDashboard(): Promise<PlansWalletV1DTO | null> {
  const res = await apiClient.get<{ success?: boolean; data?: unknown }>('/payments/account/plans-wallet', {
    // TanStack owns retries and the wallet panel owns error feedback.
    maxRetries: 0, silent: true,
  });
  if (res?.success !== true) throw new Error('Failed to load wallet');
  return res.data === null ? null : plansWalletV1Schema.parse(res.data);
}

export function usePlansWalletDashboard(userId?: string, enabled = true) {
  const queryClient = useQueryClient();
  const { user, status } = useAuth();
  const isLoggedIn = status === 'authenticated' || Boolean(user);

  const query = useQuery<PlansWalletV1DTO | null>({
    queryKey: PLANS_WALLET_QUERY_KEYS.dashboard(userId || user?.id),
    queryFn: fetchPlansWalletDashboard,
    enabled: enabled && isLoggedIn,
    staleTime: 0,
    gcTime: 5 * 60 * 1000, // 5 minutes
    retry: 1,
    refetchOnWindowFocus: true,
  });

  const invalidate = () => {
    return queryClient.invalidateQueries({
      queryKey: PLANS_WALLET_QUERY_KEYS.dashboard(userId || user?.id),
    });
  };

  return {
    ...query,
    dashboardData: query.data,
    invalidateDashboard: invalidate,
  };
}
