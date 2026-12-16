import type { User } from "@esparex/contracts";
import { type ListingStatus } from "@esparex/contracts";

export type ListingType = "ads" | "spare-parts" | "services";

export type ListingSoldReason = "sold_on_platform" | "sold_outside" | "no_longer_available";

interface UserListingPagination {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasMore: boolean;
}

export interface ListingQueryResult<T> {
    items: T[];
    pagination: UserListingPagination;
}

export interface ListingActionApis<T = unknown> {
    fetchApi: () => Promise<T[] | { data: T[]; pagination?: { total?: number; page?: number; limit?: number; hasMore?: boolean; totalPages?: number } }>;
    deleteApi: (id: string) => Promise<unknown>;
    markSoldApi: (id: string, reason?: ListingSoldReason) => Promise<unknown>;
    deactivateApi: (id: string) => Promise<unknown>;
    activateApi?: (id: string) => Promise<unknown>;
    repostApi: (id: string) => Promise<unknown>;
    queryKey: readonly unknown[];
}

export interface ListingOptions<T> extends ListingActionApis<T> {
    type: ListingType;
    activeTab: string;
    user: User | null;
    statusFilter: ListingStatus;
    page?: number;
    limit?: number;
}
