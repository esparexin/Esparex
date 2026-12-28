"use client";

import { useQuery } from "@tanstack/react-query";
import { postingEntitlementMatrixSchema, type PostingEntitlementMatrixDTO } from "@esparex/contracts";
import { useAuth } from "@/context/AuthContext";
import { apiClient } from "@/lib/api/client";
import { unwrapApiPayload } from "@/lib/api/result";

export function usePostingEntitlement(moduleType: keyof PostingEntitlementMatrixDTO, enabled = true) {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ["posting-entitlements", user?.id],
    enabled: enabled && Boolean(user),
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const response = await apiClient.get<unknown>("entitlements/posting", { maxRetries: 0, silent: true });
      return postingEntitlementMatrixSchema.parse(unwrapApiPayload(response));
    },
  });
  const entitlement = query.isError ? null : query.data?.[moduleType] ?? null;
  return {
    entitlement,
    isAllowed: entitlement?.allowed === true && entitlement.reason === "OK",
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}
