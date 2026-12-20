#!/usr/bin/env node

const mongoOptions = require('../core/src/config/db/driver-options.json');
const path = require('path');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../backend/api/.env') });

const mode = process.argv[2] || 'all';
const adminUri = process.env.ADMIN_MONGODB_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/esparex_admin';

const { activeCollections, auditDuplicates, auditOrphans, auditCanonical, auditStatus, auditPollution } = require('./catalog-integrity');
function flattenCount(result) {
    let count = 0;
    for (const value of Object.values(result)) {
        if (Array.isArray(value)) count += value.length;
        else if (value && typeof value === 'object') {
            if (Array.isArray(value.invalid)) {
                count += value.invalid.length;
                continue;
            }
            for (const nested of Object.values(value)) {
                if (nested && typeof nested === 'object' && Array.isArray(nested.invalid)) count += nested.invalid.length;
                else if (Array.isArray(nested)) count += nested.length;
            }
        }
    }
    return count;
}

async function main() {
    await mongoose.connect(adminUri, { ...mongoOptions, serverSelectionTimeoutMS: 20000, maxPoolSize: 10 });
    const db = mongoose.connection.db;
    const collections = await activeCollections(db);
    const audits = {};

    if (mode === 'duplicates' || mode === 'all') audits.duplicates = await auditDuplicates(db, collections);
    if (mode === 'orphans' || mode === 'all') audits.orphans = await auditOrphans(db, collections);
    if (mode === 'canonical' || mode === 'all') audits.canonical = await auditCanonical(db, collections);
    if (mode === 'status' || mode === 'all') audits.status = await auditStatus(db, collections);
    if (mode === 'pollution' || mode === 'all') audits.pollution = await auditPollution(db, collections);

    const summary = Object.fromEntries(Object.entries(audits).map(([key, value]) => [key, flattenCount(value)]));
    const report = {
        generatedAt: new Date().toISOString(),
        database: db.databaseName,
        mode,
        collections,
        summary,
        audits,
    };
    console.log(JSON.stringify(report, null, 2));
    await mongoose.disconnect();

    const totalFindings = Object.values(summary).reduce((sum, value) => sum + value, 0);
    process.exitCode = totalFindings > 0 ? 1 : 0;
}

main().catch(async (error) => {
    console.error('[catalog-governance-audit] failed:', error instanceof Error ? error.message : error);
    try {
        await mongoose.disconnect();
    } catch {
        // no-op
    }
    process.exit(1);
});
