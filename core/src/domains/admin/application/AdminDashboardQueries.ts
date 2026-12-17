import { adminDashboardRepository } from '../../../composition/admin';

export const getDashboardOverviewStats = async (publicAdFilter: Record<string, unknown>) => {
    return adminDashboardRepository.getDashboardOverviewStats(publicAdFilter);
};

export const getCatalogHealthMetrics = async () => {
    return adminDashboardRepository.getCatalogHealthMetrics();
};

export const getRecentAdminLogs = async (limit: number) => {
    return adminDashboardRepository.getRecentAdminLogs(limit);
};

export const getContactSubmissionsPaginated = async (
    query: Record<string, unknown>,
    skip: number,
    limit: number
) => {
    return adminDashboardRepository.getContactSubmissionsPaginated(query, skip, limit);
};

export const updateContactSubmissionById = async (id: string, status: string) => {
    return adminDashboardRepository.updateContactSubmissionById(id, status);
};

// ─── Location Analytics ───────────────────────────────────────────────────────
type ScopedQueryBuilder = (extra?: Record<string, unknown>) => Record<string, unknown>;

export const getLocationAnalyticsRawData = async (params: {
    sixMonthsAgo: Date;
    buildScopedLocationQuery: ScopedQueryBuilder;
    buildScopedAdQuery: ScopedQueryBuilder;
    buildScopedUserQuery: ScopedQueryBuilder;
    hotZoneQuery: Record<string, unknown>;
}) => {
    return adminDashboardRepository.getLocationAnalyticsRawData(params);
};

export const getHotZoneLocations = async (locationIds: string[]) => {
    return adminDashboardRepository.getHotZoneLocations(locationIds);
};

export const getAnalyticsLocations = async (locationIds: string[]) => {
    return adminDashboardRepository.getAnalyticsLocations(locationIds);
};
