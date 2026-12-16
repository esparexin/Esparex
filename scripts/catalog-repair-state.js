'use strict';


const crypto = require('crypto');
const mongoose = require('mongoose');

const args = new Set(process.argv.slice(2));
const getArg = (name, fallback = undefined) => {
  const prefix = `${name}=`;
  const found = process.argv.slice(2).find((arg) => arg.startsWith(prefix));
  return found ? found.slice(prefix.length) : fallback;
};

const apply = args.has('--apply');
const includeDuplicates = args.has('--include-duplicates');
const rollbackRunId = getArg('--rollback-run-id');
const targetDb = getArg('--db', 'admin');
const runId = getArg('--run-id', `catalog-stabilization-${new Date().toISOString().replace(/[:.]/g, '-')}`);

const mongoUri = targetDb === 'user'
  ? process.env.MONGODB_URI
  : process.env.ADMIN_MONGODB_URI || process.env.MONGODB_URI;

if (!mongoUri) {
  console.error('[catalog-stabilization] Missing MongoDB URI for selected db.');
  process.exit(1);
}

const ALL_CATALOG_COLLECTIONS = ['categories', 'brands', 'models', 'screensizes', 'servicetypes', 'spareparts'];
const CATALOG_COLLECTIONS = ALL_CATALOG_COLLECTIONS;
const LEDGER = 'catalog_migration_ledger';
const SNAPSHOTS = 'catalog_migration_snapshots';
const ID_MAP = 'catalog_id_mapping_ledger';
const DUPLICATE_SURVIVOR_LEDGER = 'catalog_duplicate_survivor_ledger';
const ORPHAN_REPAIR_LEDGER = 'catalog_orphan_repair_ledger';
const QUARANTINE_ACTOR = 'system:catalog-stabilization';
const ALLOWED_STATUS = new Set(['live', 'inactive', 'deleted']);
const POLLUTION_PATTERNS = [
  /<script[\s>]/i,
  /<\/?[a-z][\s\S]*>/i,
  /error type/i,
  /error message/i,
  /build output/i,
  /next\.js version/i,
  /stack trace/i,
  /console error/i,
  /at\s+[\w$.<>]+\s*\([^)]*:\d+:\d+\)/i,
  /webpack|turbopack|vite/i,
];
const PRODUCTION_READ_FILTER = {
  quarantined: { $ne: true },
  orphanQuarantined: { $ne: true },
  isDeleted: { $ne: true },
};

const REF_RULES = {
  categories: [
    { collection: 'brands', field: 'categoryIds', array: true },
    { collection: 'models', field: 'categoryIds', array: true },
    { collection: 'servicetypes', field: 'categoryIds', array: true },
    { collection: 'spareparts', field: 'categoryIds', array: true },
    { collection: 'ads', field: 'categoryId' },
    { collection: 'catalog_requests', field: 'categoryId' },
    { collection: 'smartalerts', field: 'criteria.categoryId' },
  ],
  brands: [
    { collection: 'models', field: 'brandId' },
    { collection: 'spareparts', field: 'brandId' },
    { collection: 'screensizes', field: 'brandId' },
    { collection: 'ads', field: 'brandId' },
    { collection: 'catalog_requests', field: 'parentBrandId' },
    { collection: 'smartalerts', field: 'criteria.brandId' },
  ],
  models: [
    { collection: 'spareparts', field: 'modelId' },
    { collection: 'variants', field: 'modelId' },
    { collection: 'ads', field: 'modelId' },
    { collection: 'smartalerts', field: 'criteria.modelId' },
  ],
  servicetypes: [
    { collection: 'ads', field: 'serviceTypeIds', array: true },
  ],
  spareparts: [
    { collection: 'ads', field: 'sparePartId' },
    { collection: 'ads', field: 'sparePartIds', array: true },
  ],
};

const idString = (value) => {
  if (!value) return null;
  if (value instanceof mongoose.Types.ObjectId) return value.toString();
  if (typeof value === 'object' && typeof value.toString === 'function') return value.toString();
  return String(value);
};

const toObjectId = (value) => new mongoose.Types.ObjectId(idString(value));
const isObjectId = (value) => Boolean(idString(value)) && mongoose.Types.ObjectId.isValid(idString(value));
const normalizeName = (value) => String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
const slugify = (value) => normalizeName(value).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const hasPollution = (value) => typeof value === 'string' && POLLUTION_PATTERNS.some((pattern) => pattern.test(value));
const isMissing = (value) => value === undefined || value === null || value === '';
const hasUsableArray = (value) => Array.isArray(value) && value.length > 0;
const stableHash = (value) => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');

async function collectionExists(db, name) {
  return (await db.listCollections({ name }, { nameOnly: true }).toArray()).length > 0;
}

async function validIdSet(db, collectionName) {
  if (!(await collectionExists(db, collectionName))) return new Set();
  const docs = await db.collection(collectionName).find({}, { projection: { _id: 1 } }).toArray();
  return new Set(docs.map((doc) => idString(doc._id)));
}

module.exports = { ALL_CATALOG_COLLECTIONS, collectionExists, apply, ID_MAP, runId, idString, normalizeName, SNAPSHOTS, rollbackRunId, LEDGER, mongoUri, targetDb, includeDuplicates, PRODUCTION_READ_FILTER, hasPollution, stableHash, QUARANTINE_ACTOR, isMissing, slugify, ALLOWED_STATUS, hasUsableArray, isObjectId, toObjectId, validIdSet, CATALOG_COLLECTIONS,  ORPHAN_REPAIR_LEDGER, REF_RULES, DUPLICATE_SURVIVOR_LEDGER };
