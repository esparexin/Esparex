/**
 * MongoDB Database Backup & Verification Operations
 *
 * Core database utility module for backup generation, retention cleanup,
 * and archive integrity verification.
 *
 * @module db/backup
 */
import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import logger from '../utils/logger';
import { env } from '../config/env';
import { BACKUP_DIR, shellQuote } from './backupVerification';

export { BACKUP_DIR, type VerificationResult, verifyBackup, verifyAllBackups, generateReport } from './backupVerification';
export const RETENTION_DAYS = parseInt(process.env.BACKUP_RETENTION_DAYS || '30', 10);

const extractDatabaseName = (uri: string): string => {
    try {
        const parsed = new URL(uri);
        const db = parsed.pathname.replace(/^\//, '');
        return db || 'unknown_db';
    } catch {
        return 'unknown_db';
    }
};

/**
 * Create backup directory if it doesn't exist
 */
export function ensureBackupDir(): void {
    if (!fs.existsSync(BACKUP_DIR)) {
        fs.mkdirSync(BACKUP_DIR, { recursive: true });
        logger.info('Created backup directory', { path: BACKUP_DIR });
    }
}

/**
 * Generate backup filename with timestamp
 */
function getBackupFilename(database: string, isEncrypted: boolean): string {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    return `${database}_${timestamp}.gz${isEncrypted ? '.enc' : ''}`;
}

/**
 * Backup a MongoDB database
 */
export function backupDatabase(uri: string, label: string): string {
    const database = extractDatabaseName(uri);
    const encryptionKey = process.env.BACKUP_ENCRYPTION_KEY;
    if (env.NODE_ENV === 'production' && !encryptionKey) {
        logger.warn('⚠️ BACKUP_ENCRYPTION_KEY missing in production. Daily snapshot backups will be unencrypted.');
    }

    const isEncrypted = !!encryptionKey;
    const backupFile = path.join(BACKUP_DIR, getBackupFilename(database, isEncrypted));
    const quotedBackupFile = shellQuote(backupFile);

    logger.info(`Starting backup: ${label}`, {
        database,
        backupFile,
    });

    try {
        let command = `mongodump --uri=${shellQuote(uri)}`;

        if (isEncrypted) {
            command += ` --archive | gzip | openssl enc -aes-256-cbc -salt -pass pass:${encryptionKey} -pbkdf2 -out ${quotedBackupFile}`;
        } else {
            command += ` --archive=${quotedBackupFile} --gzip`;
        }

        const startTime = Date.now();
        execSync(command, { stdio: 'pipe' });
        const duration = Date.now() - startTime;

        const stats = fs.statSync(backupFile);
        const sizeMB = (stats.size / 1024 / 1024).toFixed(2);

        logger.info(`Backup completed: ${label}`, {
            database,
            backupFile,
            size: `${sizeMB} MB`,
            duration: `${duration}ms`,
        });

        return backupFile;
    } catch (error) {
        logger.error(`Backup failed: ${label}`, {
            database,
            error: error instanceof Error ? error.message : String(error),
        });
        throw error;
    }
}

/**
 * Clean up old backups based on retention policy
 */
export function cleanupOldBackups(): void {
    logger.info('Cleaning up old backups', { retentionDays: RETENTION_DAYS });

    const now = Date.now();
    const retentionMs = RETENTION_DAYS * 24 * 60 * 60 * 1000;
    let deletedCount = 0;

    try {
        if (!fs.existsSync(BACKUP_DIR)) return;
        const files = fs.readdirSync(BACKUP_DIR);

        for (const file of files) {
            if (!file.endsWith('.gz') && !file.endsWith('.enc')) continue;

            const filePath = path.join(BACKUP_DIR, file);
            const stats = fs.statSync(filePath);
            const age = now - stats.mtimeMs;

            if (age > retentionMs) {
                fs.unlinkSync(filePath);
                deletedCount++;
                logger.info('Deleted old backup', { file, ageDays: Math.floor(age / (24 * 60 * 60 * 1000)) });
            }
        }

        logger.info('Cleanup & Oplog Retention Check completed', { deletedCount });
    } catch (error) {
        logger.error('Cleanup failed', {
            error: error instanceof Error ? error.message : String(error),
        });
    }
}
