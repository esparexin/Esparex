'use strict';
const { ALL_CATALOG_COLLECTIONS, validIdSet, collectionExists, PRODUCTION_READ_FILTER, idString, isObjectId, toObjectId, ORPHAN_REPAIR_LEDGER, runId, normalizeName } = require('./catalog-repair-state');

module.exports = function createOrphansOperations({ updateWithSnapshot, writeNamedLedger }) {
  const { chooseSurvivor, referenceCountFor, migrateReferences } = require('./catalog-duplicates');


  async function classifyOrphans(db) {
    const valid = {};
    for (const collection of ALL_CATALOG_COLLECTIONS) valid[collection] = await validIdSet(db, collection);
    const findings = [];
    const rules = {
      models: [{ field: 'brandId', target: 'brands' }, { field: 'categoryIds', target: 'categories', array: true }],
      spareparts: [
        { field: 'categoryIds', target: 'categories', array: true },
        { field: 'brandId', target: 'brands', optional: true },
        { field: 'modelId', target: 'models', optional: true },
      ],
      brands: [{ field: 'categoryIds', target: 'categories', array: true }],
      servicetypes: [{ field: 'categoryIds', target: 'categories', array: true }],
      screensizes: [{ field: 'categoryId', target: 'categories' }, { field: 'brandId', target: 'brands', optional: true }],
    };

    for (const [collection, collectionRules] of Object.entries(rules)) {
      if (!(await collectionExists(db, collection))) continue;
      const docs = await db.collection(collection).find(PRODUCTION_READ_FILTER).toArray();
      for (const doc of docs) {
        for (const rule of collectionRules) {
          const rawValues = rule.array ? (Array.isArray(doc[rule.field]) ? doc[rule.field] : []) : [doc[rule.field]];
          const invalidIds = rawValues.map(idString).filter((id) => id && !valid[rule.target].has(id));
          if (invalidIds.length === 0) continue;
          const validRemaining = rawValues.map(idString).filter((id) => id && valid[rule.target].has(id));
          const classification = rule.array && validRemaining.length > 0 ? 'recoverable' : 'quarantine-required';
          findings.push({
            collection,
            sourceId: idString(doc._id),
            name: doc.name,
            field: rule.field,
            target: rule.target,
            invalidIds,
            classification,
          });
        }
      }
    }
    return findings;
  }

  async function repairOrphans(db) {
    const deprecatedParentRepair = await repairDeprecatedCategoryReferences(db);
    const findings = await classifyOrphans(db);
    const summary = { recoverable: 0, mergeable: 0, quarantineRequired: 0, repaired: 0, quarantined: 0 };

    for (const finding of findings) {
      if (finding.classification === 'recoverable') {
        summary.recoverable += 1;
        const invalidObjectIds = finding.invalidIds.filter(isObjectId).map(toObjectId);
        await updateWithSnapshot(
          db,
          finding.collection,
          { _id: toObjectId(finding.sourceId) },
          { $pull: { [finding.field]: { $in: invalidObjectIds } } },
          {
            sourceId: finding.sourceId,
            repairType: 'orphan-reference-pull-invalid',
            details: { ...finding, deprecatedParentRepair },
          }
        );
        for (const invalidId of finding.invalidIds) {
          await writeNamedLedger(db, ORPHAN_REPAIR_LEDGER, {
            orphanId: finding.sourceId,
            oldReference: invalidId,
            newReference: null,
            repairType: 'recoverable-pull-invalid',
            collection: finding.collection,
            field: finding.field,
          });
        }
        summary.repaired += 1;
        continue;
      }

      summary.quarantineRequired += 1;
      await updateWithSnapshot(
        db,
        finding.collection,
        { _id: toObjectId(finding.sourceId), orphanQuarantined: { $ne: true } },
        {
          $set: {
            orphanQuarantined: true,
            orphanReason: `${finding.field}->${finding.target}`,
            orphanInvalidIds: finding.invalidIds,
            needsReview: true,
            isActive: false,
            status: 'inactive',
            quarantineRunId: runId,
          },
        },
        {
          sourceId: finding.sourceId,
          repairType: 'orphan-quarantine-required',
          details: finding,
        }
      );
      for (const invalidId of finding.invalidIds) {
        await writeNamedLedger(db, ORPHAN_REPAIR_LEDGER, {
          orphanId: finding.sourceId,
          oldReference: invalidId,
          newReference: null,
          repairType: 'quarantine-required',
          collection: finding.collection,
          field: finding.field,
        });
      }
      summary.quarantined += 1;
    }

    return { deprecatedParentRepair, summary, findings };
  }

  async function findCanonicalSurvivor(db, collection, doc) {
    const canonicalName = normalizeName(doc.canonicalName || doc.name);
    const slug = doc.slug ? String(doc.slug).trim().toLowerCase() : null;
    const query = {
      _id: { $ne: doc._id },
      isDeleted: { $ne: true },
      quarantined: { $ne: true },
      orphanQuarantined: { $ne: true },
      status: 'live',
      $or: [
        ...(canonicalName ? [{ canonicalName }] : []),
        ...(slug ? [{ slug }] : []),
        ...(doc.name ? [{ name: doc.name }] : []),
      ],
    };
    if (query.$or.length === 0) return null;
    const candidates = await db.collection(collection).find(query).toArray();
    if (candidates.length === 0) return null;
    return chooseSurvivor(candidates);
  }

  async function repairDeprecatedCategoryReferences(db) {
    if (!(await collectionExists(db, 'categories'))) return { candidates: 0, repairedReferences: 0 };
    const deprecatedCategories = await db.collection('categories').find({
      isDeleted: true,
      $or: [{ canonicalName: { $type: 'string' } }, { slug: { $type: 'string' } }, { name: { $type: 'string' } }],
    }).toArray();

    let repairedReferences = 0;
    let candidates = 0;
    for (const deprecated of deprecatedCategories) {
      const survivor = await findCanonicalSurvivor(db, 'categories', deprecated);
      if (!survivor) continue;
      candidates += 1;
      const sourceId = idString(deprecated._id);
      const targetId = idString(survivor._id);
      const before = await referenceCountFor(db, 'categories', deprecated._id);
      repairedReferences += await migrateReferences(db, 'categories', deprecated._id, survivor._id);
      await writeNamedLedger(db, ORPHAN_REPAIR_LEDGER, {
        orphanId: sourceId,
        oldReference: sourceId,
        newReference: targetId,
        repairType: 'deprecated-parent',
        collection: 'categories',
        referenceCount: before.total,
        confidence: 'high',
      });
    }
    return { candidates, repairedReferences };
  }

  return { classifyOrphans, repairOrphans };
};
