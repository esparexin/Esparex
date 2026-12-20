#!/usr/bin/env node
'use strict';

const mongoOptions = require('../core/src/config/db/driver-options.json');
const path = require('path');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../backend/api/.env') });

const { ALL_CATALOG_COLLECTIONS, collectionExists, apply, ID_MAP, runId, idString, stableHash, normalizeName, SNAPSHOTS, rollbackRunId, LEDGER, mongoUri, ORPHAN_REPAIR_LEDGER, DUPLICATE_SURVIVOR_LEDGER, targetDb, includeDuplicates } = require('./catalog-repair-state');
const { duplicateGroups, repairDuplicates } = require('./catalog-duplicates')({ updateWithSnapshot, writeNamedLedger });
const { classifyOrphans, repairOrphans } = require('./catalog-orphans')({ updateWithSnapshot, writeNamedLedger });
const { quarantinePollution, backfillGovernanceFields } = require('./catalog-backfill')({ updateWithSnapshot });

async function ensureMetaIndexes(db) {
  if (!apply && !rollbackRunId) return;
  await db.collection(LEDGER).createIndex({ runId: 1, collection: 1, sourceId: 1, repairType: 1 });
  await db.collection(SNAPSHOTS).createIndex({ runId: 1, collection: 1, sourceId: 1 }, { unique: true });
  await db.collection(ID_MAP).createIndex({ runId: 1, collection: 1, userDbId: 1, adminDbId: 1 });
  await db.collection(DUPLICATE_SURVIVOR_LEDGER).createIndex({ runId: 1, collection: 1, duplicateId: 1, survivorId: 1 });
  await db.collection(ORPHAN_REPAIR_LEDGER).createIndex({ runId: 1, collection: 1, orphanId: 1, oldReference: 1 });
}

async function snapshotDoc(db, collection, doc) {
  if (!apply || !doc) return;
  await db.collection(SNAPSHOTS).updateOne(
    { runId, collection, sourceId: idString(doc._id) },
    {
      $setOnInsert: {
        runId,
        collection,
        sourceId: idString(doc._id),
        originalDoc: doc,
        originalHash: stableHash(doc),
        createdAt: new Date(),
      },
    },
    { upsert: true }
  );
}

async function writeLedger(db, entry) {
  const doc = {
    runId,
    timestamp: new Date(),
    applied: apply,
    ...entry,
  };
  if (apply) await db.collection(LEDGER).insertOne(doc);
  return doc;
}

async function writeNamedLedger(db, collectionName, entry) {
  const doc = {
    runId,
    timestamp: new Date(),
    applied: apply,
    ...entry,
  };
  if (apply) await db.collection(collectionName).insertOne(doc);
  return doc;
}

async function updateWithSnapshot(db, collection, filter, update, ledger) {
  const docs = await db.collection(collection).find(filter).toArray();
  for (const doc of docs) await snapshotDoc(db, collection, doc);
  if (apply && docs.length > 0) await db.collection(collection).updateMany(filter, update);
  await writeLedger(db, {
    collection,
    sourceId: ledger.sourceId || null,
    targetId: ledger.targetId || null,
    repairType: ledger.repairType,
    affectedCount: docs.length,
    details: ledger.details || {},
  });
  return docs.length;
}

async function prepareIdMappingLedger(db) {
  const summary = {};
  for (const collection of ALL_CATALOG_COLLECTIONS) {
    if (!(await collectionExists(db, collection))) continue;
    const docs = await db.collection(collection).find({}, { projection: { _id: 1, canonicalName: 1, name: 1, status: 1 } }).toArray();
    summary[collection] = docs.length;
    if (!apply) continue;
    for (const doc of docs) {
      await db.collection(ID_MAP).updateOne(
        { runId, collection, adminDbId: idString(doc._id) },
        {
          $setOnInsert: {
            runId,
            userDbId: null,
            adminDbId: idString(doc._id),
            collection,
            canonicalName: doc.canonicalName || normalizeName(doc.name),
            migrationStatus: 'admin-catalog-not-cut-over',
            createdAt: new Date(),
          },
        },
        { upsert: true }
      );
    }
  }
  return summary;
}

async function indexReadiness(db) {
  const duplicatePlan = await duplicateGroups(db);
  const orphans = await classifyOrphans(db);
  return {
    ready: duplicatePlan.length === 0 && orphans.length === 0,
    duplicateGroups: duplicatePlan.length,
    orphanFindings: orphans.length,
    requiredIndexes: {
      brands: { canonicalName: 1, categoryIds: 1 },
      models: { canonicalName: 1, brandId: 1 },
      servicetypes: { canonicalName: 1, categoryIds: 1 },
      spareparts: { canonicalName: 1, categoryIds: 1 },
    },
  };
}

async function rollback(db) {
  const snapshots = await db.collection(SNAPSHOTS).find({ runId: rollbackRunId }).toArray();
  for (const snapshot of snapshots.reverse()) {
    await db.collection(snapshot.collection).replaceOne(
      { _id: snapshot.originalDoc._id },
      snapshot.originalDoc,
      { upsert: true }
    );
  }
  await db.collection(LEDGER).insertOne({
    runId: rollbackRunId,
    timestamp: new Date(),
    applied: true,
    collection: '*',
    sourceId: null,
    targetId: null,
    repairType: 'rollback',
    affectedCount: snapshots.length,
  });
  return { restoredSnapshots: snapshots.length };
}

async function main() {
  await mongoose.connect(mongoUri, { ...mongoOptions, serverSelectionTimeoutMS: 20000, maxPoolSize: 10 });
  const db = mongoose.connection.db;
  await ensureMetaIndexes(db);

  if (rollbackRunId) {
    const result = await rollback(db);
    console.log(JSON.stringify({ mode: 'rollback', database: db.databaseName, rollbackRunId, result }, null, 2));
    return;
  }

  const report = {
    generatedAt: new Date().toISOString(),
    runId,
    database: db.databaseName,
    targetDb,
    mode: apply ? 'apply' : 'dry-run',
    includeDuplicates,
    phases: {
      pollutionQuarantine: await quarantinePollution(db),
      governanceBackfill: await backfillGovernanceFields(db),
      orphanRepair: await repairOrphans(db),
      duplicateRepair: await repairDuplicates(db),
      migrationPreparation: await prepareIdMappingLedger(db),
      indexReadiness: await indexReadiness(db),
    },
  };
  console.log(JSON.stringify(report, null, 2));
}

main()
  .catch((error) => {
    console.error('[catalog-stabilization] failed:', error instanceof Error ? error.stack || error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => undefined);
  });