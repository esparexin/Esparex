'use strict';
const { idString, ALL_CATALOG_COLLECTIONS, collectionExists, normalizeName, REF_RULES, toObjectId, includeDuplicates, QUARANTINE_ACTOR, runId, DUPLICATE_SURVIVOR_LEDGER, apply } = require('./catalog-repair-state');

module.exports = function createDuplicatesOperations({ updateWithSnapshot, writeNamedLedger }) {
  function duplicateScope(doc, collection) {
    if (collection === 'models') return `brand:${idString(doc.brandId) || 'none'}`;
    if (collection === 'brands' || collection === 'servicetypes' || collection === 'spareparts') {
      const categoryIds = Array.isArray(doc.categoryIds) ? doc.categoryIds.map(idString).filter(Boolean).sort() : [];
      return `categories:${categoryIds.join(',') || 'none'}`;
    }
    if (collection === 'screensizes') return `category:${idString(doc.categoryId) || 'none'}:brand:${idString(doc.brandId) || 'none'}`;
    return 'global';
  }

  async function duplicateGroups(db) {
    const groups = [];
    for (const collection of ALL_CATALOG_COLLECTIONS) {
      if (!(await collectionExists(db, collection))) continue;
      const docs = await db.collection(collection).find({ isDeleted: { $ne: true }, quarantined: { $ne: true } }).toArray();
      const byKey = new Map();
      for (const doc of docs) {
        const name = normalizeName(doc.canonicalName || doc.name);
        if (!name) continue;
        const key = `${name}|${duplicateScope(doc, collection)}`;
        const bucket = byKey.get(key) || [];
        bucket.push(doc);
        byKey.set(key, bucket);
      }
      for (const [key, bucket] of byKey.entries()) {
        if (bucket.length > 1) groups.push({ collection, key, docs: bucket });
      }
    }
    return groups;
  }

  function chooseSurvivor(docs) {
    return [...docs].sort((a, b) => {
      const score = (doc) =>
        (doc.status === 'live' ? 100 : 0) +
        (doc.isActive !== false ? 20 : 0) +
        (doc.canonicalName ? 10 : 0) +
        (doc.slug ? 5 : 0);
      const diff = score(b) - score(a);
      if (diff !== 0) return diff;
      return String(a.createdAt || a._id).localeCompare(String(b.createdAt || b._id));
    })[0];
  }

  async function referenceCountFor(db, sourceCollection, sourceId) {
    const rules = REF_RULES[sourceCollection] || [];
    const counts = {};
    let total = 0;
    for (const rule of rules) {
      if (!(await collectionExists(db, rule.collection))) continue;
      const oid = toObjectId(sourceId);
      const filter = { [rule.field]: rule.array ? { $in: [oid] } : oid };
      const count = await db.collection(rule.collection).countDocuments(filter);
      counts[`${rule.collection}.${rule.field}`] = count;
      total += count;
    }
    return { total, counts };
  }

  function mergeArrayValues(...arrays) {
    const seen = new Map();
    for (const arr of arrays) {
      if (!Array.isArray(arr)) continue;
      for (const value of arr) {
        const key = idString(value) || String(value);
        if (!key || seen.has(key)) continue;
        seen.set(key, value);
      }
    }
    return Array.from(seen.values());
  }

  async function migrateReferences(db, sourceCollection, sourceId, targetId) {
    const rules = REF_RULES[sourceCollection] || [];
    let affected = 0;
    for (const rule of rules) {
      if (!(await collectionExists(db, rule.collection))) continue;
      const from = toObjectId(sourceId);
      const to = toObjectId(targetId);
      const filter = { [rule.field]: rule.array ? { $in: [from] } : from };
      const update = rule.array
        ? [
            {
              $set: {
                [rule.field]: {
                  $setUnion: [
                    {
                      $filter: {
                        input: { $ifNull: [`$${rule.field}`, []] },
                        as: 'entry',
                        cond: { $ne: ['$$entry', from] },
                      },
                    },
                    [to],
                  ],
                },
              },
            },
          ]
        : { $set: { [rule.field]: to } };
      affected += await updateWithSnapshot(db, rule.collection, filter, update, {
        sourceId,
        targetId,
        repairType: `reference-migrate:${sourceCollection}`,
        details: { field: rule.field },
      });
    }
    return affected;
  }

  async function repairDuplicates(db) {
    const groups = await duplicateGroups(db);
    const summary = { groups: groups.length, merged: 0, skipped: includeDuplicates ? 0 : groups.length, referenceUpdates: 0 };
    if (!includeDuplicates) return { summary, groups: groups.map((group) => ({ collection: group.collection, key: group.key, ids: group.docs.map((doc) => idString(doc._id)) })) };

    for (const group of groups) {
      const docsWithRefs = [];
      for (const doc of group.docs) {
        docsWithRefs.push({ doc, refs: await referenceCountFor(db, group.collection, doc._id) });
      }
      const survivor = [...docsWithRefs].sort((a, b) => {
        const refDiff = b.refs.total - a.refs.total;
        if (refDiff !== 0) return refDiff;
        return idString(chooseSurvivor([a.doc, b.doc])._id) === idString(a.doc._id) ? -1 : 1;
      })[0].doc;
      const deprecated = group.docs.filter((doc) => idString(doc._id) !== idString(survivor._id));
      for (const doc of deprecated) {
        const referenceCount = await referenceCountFor(db, group.collection, doc._id);
        const migratedReferences = await migrateReferences(db, group.collection, doc._id, survivor._id);
        summary.referenceUpdates += migratedReferences;
        const aliases = Array.from(new Set([...(survivor.aliases || []), ...(doc.aliases || []), doc.name, doc.displayName, doc.canonicalName].filter(Boolean).map(String)));
        const categoryIds = mergeArrayValues(survivor.categoryIds, doc.categoryIds);
        const survivorPatch = { aliases };
        if (categoryIds.length > 0) survivorPatch.categoryIds = categoryIds;
        await updateWithSnapshot(db, group.collection, { _id: survivor._id }, { $set: survivorPatch }, {
          sourceId: idString(survivor._id),
          targetId: idString(doc._id),
          repairType: 'duplicate-metadata-merge',
          details: { deprecatedId: idString(doc._id), mergedFields: Object.keys(survivorPatch) },
        });
        await updateWithSnapshot(db, group.collection, { _id: doc._id }, {
          $set: {
            isDeleted: true,
            deletedAt: new Date(),
            deletedBy: QUARANTINE_ACTOR,
            isActive: false,
            status: 'deleted',
            duplicateOf: survivor._id,
            deprecatedBy: survivor._id,
            duplicateRepairRunId: runId,
          },
        }, {
          sourceId: idString(doc._id),
          targetId: idString(survivor._id),
          repairType: 'duplicate-soft-delete',
        });
        await writeNamedLedger(db, DUPLICATE_SURVIVOR_LEDGER, {
          duplicateId: idString(doc._id),
          survivorId: idString(survivor._id),
          collection: group.collection,
          canonicalName: doc.canonicalName || normalizeName(doc.name),
          migrationStatus: apply ? 'applied' : 'dry-run',
          referenceCount: referenceCount.total,
          referenceBreakdown: referenceCount.counts,
          migratedReferences,
        });
        summary.merged += 1;
      }
    }
    return { summary };
  }

  return { duplicateGroups, repairDuplicates, chooseSurvivor, referenceCountFor, migrateReferences };
};
