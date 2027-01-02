import { getUserConnection } from '../../../config/db';
import logger from '../../../utils/logger';

export class MongoUnitOfWorkBase {
    async executeTransaction<T>(work: (context: unknown) => Promise<T>): Promise<T> {
        const session = await getUserConnection().startSession();
        try {
            session.startTransaction();
            let result: T;
            try {
                result = await work(session);
            } catch (error) {
                if (session.inTransaction()) {
                    await session.abortTransaction().catch(() => logger.error('Transaction rollback failed'));
                }
                throw error;
            }
            // The driver handles retryable commits. Never replay a callback with external effects.
            await session.commitTransaction();
            return result;
        } finally {
            await session.endSession().catch(() => logger.warn('Transaction session cleanup failed'));
        }
    }
}
