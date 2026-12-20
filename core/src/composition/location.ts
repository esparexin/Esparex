import { MongoLocationRepositoryAdapter } from '../adapters/outbound/database/location/MongoLocationRepositoryAdapter';
import { MongoLocationAnalyticsRepositoryAdapter } from '../adapters/outbound/database/location/MongoLocationAnalyticsRepositoryAdapter';
import { MongoAdminBoundaryRepositoryAdapter } from '../adapters/outbound/database/location/MongoAdminBoundaryRepositoryAdapter';
import { MongoGeofenceRepositoryAdapter } from '../adapters/outbound/database/location/MongoGeofenceRepositoryAdapter';
import { MongoLocationEventRepositoryAdapter } from '../adapters/outbound/database/location/MongoLocationEventRepositoryAdapter';
import type { LocationRepositoryPort } from '../domains/location/ports/LocationRepositoryPort';
import type { LocationAnalyticsRepositoryPort } from '../domains/location/ports/LocationAnalyticsRepositoryPort';
import type { AdminBoundaryRepositoryPort } from '../domains/location/ports/AdminBoundaryRepositoryPort';
import type { GeofenceRepositoryPort } from '../domains/location/ports/GeofenceRepositoryPort';
import type { LocationEventRepositoryPort } from '../domains/location/ports/LocationEventRepositoryPort';

export const locationRepository: LocationRepositoryPort = new MongoLocationRepositoryAdapter();
export const locationAnalyticsRepository: LocationAnalyticsRepositoryPort = new MongoLocationAnalyticsRepositoryAdapter();
export const adminBoundaryRepository: AdminBoundaryRepositoryPort = new MongoAdminBoundaryRepositoryAdapter();
export const geofenceRepository: GeofenceRepositoryPort = new MongoGeofenceRepositoryAdapter();
export const locationEventRepository: LocationEventRepositoryPort = new MongoLocationEventRepositoryAdapter();

