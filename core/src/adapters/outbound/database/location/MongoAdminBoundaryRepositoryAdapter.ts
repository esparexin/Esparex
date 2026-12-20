import type { Query, UpdateQuery } from 'mongoose';
import AdminBoundary, { type IAdminBoundary } from '../../../../models/AdminBoundary';
import type { AdminBoundaryRepositoryPort } from '../../../../domains/location/ports/AdminBoundaryRepositoryPort';

export class MongoAdminBoundaryRepositoryAdapter implements AdminBoundaryRepositoryPort {
    public findBoundaries(query: Record<string, unknown>): Query<IAdminBoundary[], IAdminBoundary> {
        return AdminBoundary.find(query) as Query<IAdminBoundary[], IAdminBoundary>;
    }

    public countBoundaries(query: Record<string, unknown>): Query<number, IAdminBoundary> {
        return AdminBoundary.countDocuments(query) as Query<number, IAdminBoundary>;
    }

    public async upsertBoundary(
        query: Record<string, unknown>, 
        update: UpdateQuery<IAdminBoundary>, 
        options?: Record<string, unknown>
    ): Promise<IAdminBoundary | null> {
        return AdminBoundary.findOneAndUpdate(query, update, options ?? { returnDocument: 'after', upsert: true }) as Promise<IAdminBoundary | null>;
    }
}
