/**
 * MongoDB Database Backup & Verification Operations
 *
 * Core database utility module for backup generation, retention cleanup,
 * and archive integrity verification.
 *
 * @module db/backup
 */
import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import logger from '../utils/logger';
import { env } from '../config/env';
import { BACKUP_DIR, verifyBackup } from './backupVerification';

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
        throw new Error('Production backup encryption key required');
    }
    if (encryptionKey && /[\r\n]/.test(encryptionKey)) throw new Error('Invalid multiline backup key');
    if (database === 'unknown_db' || path.basename(database) !== database) throw new Error('Invalid backup target');
    ensureBackupDir();
    const backupFile = path.join(BACKUP_DIR, getBackupFilename(database, !!encryptionKey));
    // Only fixed commands reach Bash. Pass credentials over stdin and the dump config through a pipe.
    const dump = 'umask 077; IFS= read -r config && mongodump --config=<(printf "%s" "$config") --archive --gzip 3<&- </dev/null';
    const command = encryptionKey
        ? dump + ' | openssl enc -aes-256-cbc -salt -pass fd:3 -pbkdf2 -out "$1"'
        : dump + ' > "$1"';
    try {
        execFileSync('bash', ['-o', 'pipefail', '-c', 'exec 3<&0; ' + command, 'backup', backupFile], {
            input: JSON.stringify({ uri }) + '\n' + (encryptionKey || ''),
            env: { PATH: process.env.PATH },
            stdio: 'pipe',
        });
        if (!verifyBackup(backupFile).valid) throw new Error('Archive integrity check failed');
        logger.info('Backup integrity verified', { database, label });
        return backupFile;
    } catch {
        throw new Error('Database backup or integrity verification failed');
    }
}

/**
 * Clean up old backups based on retention policy
 */
export function cleanupOldBackups(): void {
    if (!Number.isSafeInteger(RETENTION_DAYS) || RETENTION_DAYS <= 0) throw new Error('Invalid backup retention');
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
