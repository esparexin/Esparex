import { useQuery } from '@tanstack/react-query';
import { userBenefitsResponseSchema, type UserBenefitsResponseDTO, type ApiResponse } from '@esparex/contracts';
import { apiClient } from '@/lib/api/client';
import { queryKeys } from '@/hooks/queries/queryKeys';
import { useCurrentUser } from '@/hooks/useCurrentUser';

async function fetchUserBenefitsApi(): Promise<UserBenefitsResponseDTO | null> {
    const response = await apiClient.get<ApiResponse<UserBenefitsResponseDTO>>('users/benefits/resolve', {
        silent: true,
    });

    if (!response?.success) return null;

    const rawData: unknown = response.data;
    const payload = rawData && typeof rawData === 'object' && 'data' in rawData ? rawData.data : rawData;
    return userBenefitsResponseSchema.parse(payload);
}

export function useUserBenefits() {
    const { status } = useCurrentUser();

    const { data: benefits, isLoading, error } = useQuery({
        queryKey: queryKeys.user.benefits(),
        queryFn: fetchUserBenefitsApi,
        staleTime: 60 * 1000,
        gcTime: 5 * 60 * 1000,
        enabled: status === 'authenticated',
    });

    return {
        benefits: benefits ?? null,
        isLoading,
        error: error ? (error instanceof Error ? error.message : 'Unknown error') : null,
    };
}
