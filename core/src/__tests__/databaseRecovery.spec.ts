import childProcess, { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { MongoUnitOfWorkBase } from '../adapters/outbound/database/MongoUnitOfWorkBase';
import { runBackupCommand, verifyBackup } from '../db/backupVerification';

const session = {
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    abortTransaction: jest.fn().mockResolvedValue(undefined),
    inTransaction: jest.fn(() => true),
    endSession: jest.fn().mockResolvedValue(undefined),
};
jest.mock('../config/db', () => ({ getUserConnection: () => ({ startSession: async () => session }) }));
const unit = new MongoUnitOfWorkBase();

beforeEach(() => jest.clearAllMocks());

it('aborts failed work without retrying outside the session', async () => {
    const work = jest.fn().mockRejectedValue(new Error('transaction interrupted'));
    await expect(unit.executeTransaction(work)).rejects.toThrow('interrupted');
    expect(work).toHaveBeenCalledTimes(1);
    expect(session.abortTransaction).toHaveBeenCalledTimes(1);
    expect(session.endSession).toHaveBeenCalledTimes(1);
});

it('does not replay business writes on uncertain commit', async () => {
    session.commitTransaction.mockRejectedValueOnce(new Error('transaction commit uncertain'));
    const work = jest.fn().mockResolvedValue(1);
    await expect(unit.executeTransaction(work)).rejects.toThrow('uncertain');
    expect(work).toHaveBeenCalledTimes(1);
    expect(session.abortTransaction).not.toHaveBeenCalled();
    expect(session.endSession).toHaveBeenCalledTimes(1);
});

it('returns the result after committing the bound write', async () => {
    const work = jest.fn().mockResolvedValue(0);
    expect(await unit.executeTransaction(work)).toBe(0);
    expect(work).toHaveBeenCalledWith(session);
    expect(session.commitTransaction).toHaveBeenCalledTimes(1);
});

it('never opens a writable stdin pipe for a file-only gzip command', async () => {
    const spawn = jest.spyOn(childProcess, 'spawn');
    try {
        await runBackupCommand('gzip', ['--version']);
        expect(spawn.mock.results[0].value.stdin).toBeNull();
    } finally {
        spawn.mockRestore();
    }
});

it('rejects a broken pipe when the backup command requires input', async () => {
    const spawn = jest.spyOn(childProcess, 'spawn');
    try {
        const command = runBackupCommand('bash', ['-c', 'cat >/dev/null'], 'input');
        const pipe = spawn.mock.results[0].value.stdin;
        const error = Object.assign(new Error('Broken pipe'), { code: 'EPIPE' });
        pipe.emit('error', error);
        await expect(command).rejects.toBe(error);
    } finally {
        spawn.mockRestore();
    }
});

it('checks encrypted and plain gzip streams and rejects a wrong key or truncation', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'archive-check-'));
    const previous = process.env.BACKUP_ENCRYPTION_KEY;
    try {
        const plain = join(dir, 'test archive.gz');
        const encrypted = plain + '.enc';
        const data = gzipSync(randomBytes(150000));
        writeFileSync(plain, data);
        process.env.BACKUP_ENCRYPTION_KEY = randomBytes(32).toString('hex');
        execFileSync('openssl', ['enc', '-aes-256-cbc', '-salt', '-pbkdf2', '-pass',
            'env:BACKUP_ENCRYPTION_KEY', '-in', plain, '-out', encrypted], { env: process.env });
        // A subprocess must still be pending after the current microtask turn.
        const verification = verifyBackup(plain);
        const first = await Promise.race([verification, Promise.resolve('pending')]);
        expect(first).toBe('pending');
        expect((await verification).valid).toBe(true);
        expect((await verifyBackup(encrypted)).valid).toBe(true);
        process.env.BACKUP_ENCRYPTION_KEY = 'incorrect';
        expect((await verifyBackup(encrypted)).valid).toBe(false);
        delete process.env.BACKUP_ENCRYPTION_KEY;
        expect((await verifyBackup(encrypted)).valid).toBe(false);
        writeFileSync(plain, data.subarray(0, -10));
        expect((await verifyBackup(plain)).valid).toBe(false);
    } finally {
        if (previous === undefined) delete process.env.BACKUP_ENCRYPTION_KEY;
        else process.env.BACKUP_ENCRYPTION_KEY = previous;
        rmSync(dir, { recursive: true });
    }
});
