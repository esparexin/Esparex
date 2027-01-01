import { spawn } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import logger from '../utils/logger';

// Keep worker heartbeats running and keep command output and credentials out of logs.
export const runBackupCommand = (tool: 'bash' | 'gzip', args: string[], input?: string) =>
    new Promise<void>((resolve, reject) => {
        // File-only gzip can exit before even an empty stdin write reaches it.
        const child = spawn(tool, args, {
            env: { PATH: process.env.PATH },
            stdio: [input ? 'pipe' : 'ignore', 'ignore', 'ignore'],
        });
        child.once('error', reject);
        child.stdin?.once('error', reject);
        child.once('close', code => code === 0 ? resolve() : reject(new Error('Backup command failed')));
        child.stdin?.end(input);
    });

export const BACKUP_DIR = process.env.BACKUP_DIR || path.join(process.cwd(), 'backups');

const MIN_BACKUP_SIZE_MB = 0.1;

export interface VerificationResult {
    file: string;
    valid: boolean;
    size: string;
    collections?: number;
    error?: string;
}

/**
 * Verify a single backup file
 */
export async function verifyBackup(backupFile: string): Promise<VerificationResult> {
    const result: VerificationResult = {
        file: path.basename(backupFile),
        valid: false,
        size: '0 MB',
    };

    try {
        if (!fs.existsSync(backupFile)) {
            result.error = 'File not found';
            return result;
        }

        const stats = fs.statSync(backupFile);
        const sizeMB = stats.size / 1024 / 1024;
        result.size = `${sizeMB.toFixed(2)} MB`;

        if (sizeMB < MIN_BACKUP_SIZE_MB) {
            result.error = `File too small (< ${MIN_BACKUP_SIZE_MB} MB)`;
            return result;
        }

        try {
            if (backupFile.endsWith('.enc')) {
                const key = process.env.BACKUP_ENCRYPTION_KEY;
                if (!key) throw new Error('Backup encryption key required');
                await runBackupCommand('bash', ['-o', 'pipefail', '-c',
                    'openssl enc -d -aes-256-cbc -pbkdf2 -pass stdin -in "$1" | gzip -t',
                    'verify-backup', backupFile], key);
            } else {
                await runBackupCommand('gzip', ['-t', '--', backupFile]);
            }
            result.valid = true;
        } catch {
            result.error = 'Backup decryption or gzip integrity check failed';
            return result;
        }

        return result;
    } catch (error) {
        result.error = error instanceof Error ? error.message : String(error);
        return result;
    }
}

/**
 * Verify all backups in directory
 */
export async function verifyAllBackups(): Promise<VerificationResult[]> {
    const results: VerificationResult[] = [];

    try {
        if (!fs.existsSync(BACKUP_DIR)) {
            logger.warn('No backup files found', { backupDir: BACKUP_DIR });
            return results;
        }

        const files = fs.readdirSync(BACKUP_DIR)
            .filter(file => file.endsWith('.gz') || file.endsWith('.gz.enc'))
            .sort()
            .reverse();

        if (files.length === 0) {
            logger.warn('No backup files found', { backupDir: BACKUP_DIR });
            return results;
        }

        logger.info(`Verifying ${files.length} backup files...`);

        for (const file of files) {
            const filePath = path.join(BACKUP_DIR, file);
            const result = await verifyBackup(filePath);
            results.push(result);

            if (result.valid) {
                logger.info(`✅ ${file}`, {
                    size: result.size,
                });
            } else {
                logger.error(`❌ ${file}`, { error: result.error });
            }
        }

        return results;
    } catch (error) {
        logger.error('Failed to verify backups', {
            error: error instanceof Error ? error.message : String(error),
        });
        throw error;
    }
}

/**
 * Generate verification report
 */
export function generateReport(results: VerificationResult[]): { total: number; valid: number; invalid: number } {
    const total = results.length;
    const valid = results.filter(r => r.valid).length;
    const invalid = total - valid;

    logger.info('Verification Report', {
        total,
        valid,
        invalid,
        successRate: `${total > 0 ? ((valid / total) * 100).toFixed(1) : 0}%`,
    });

    if (invalid > 0) {
        logger.warn('Invalid backups found:', {
            files: results.filter(r => !r.valid).map(r => ({
                file: r.file,
                error: r.error,
            })),
        });
    }

    return { total, valid, invalid };
}
