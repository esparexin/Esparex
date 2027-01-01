/**
 * Automated backup job runner.
 *
 * Triggered by the scheduler BullMQ worker using repeatable jobs.
 *
 * @module jobs/backup.job
 */

import { backupDatabase, cleanupOldBackups } from '../db/backup';
import { env, isProduction } from '../config/env';
import logger from '../utils/logger';
import { runWithDistributedJobLock } from '../utils/distributedJobLock';

/**
 * Run backup job
 */
export async function runBackupJob() {
    const enableBackups = env.ENABLE_AUTO_BACKUPS || isProduction;
    if (!enableBackups) {
        logger.info('Automated backups disabled (set ENABLE_AUTO_BACKUPS=true to enable)');
        return;
    }

    await runWithDistributedJobLock(
        'database_backup_job',
        { ttlMs: 6 * 60 * 60 * 1000, throwOnUnavailable: true },
        async () => {
            logger.info('Starting automated backup job');
            await backupDatabase(env.MONGODB_URI, 'User Database');
            await backupDatabase(env.ADMIN_MONGODB_URI, 'Admin Database');
            cleanupOldBackups();
            logger.info('Automated backup job completed');
        }
    );
}
