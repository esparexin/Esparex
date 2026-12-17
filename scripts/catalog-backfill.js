'use strict';
const { ALL_CATALOG_COLLECTIONS, collectionExists, PRODUCTION_READ_FILTER, hasPollution, runId, QUARANTINE_ACTOR, idString, isMissing, normalizeName, slugify, ALLOWED_STATUS, hasUsableArray, isObjectId, toObjectId, validIdSet, CATALOG_COLLECTIONS } = require('./catalog-repair-state');

module.exports = function createBackfillOperations({ updateWithSnapshot }) {
  async function quarantinePollution(db) {
    const fields = ['name', 'displayName', 'canonicalName', 'slug', 'description', 'rejectionReason'];
    const summary = {};
    for (const collection of ALL_CATALOG_COLLECTIONS) {
      if (!(await collectionExists(db, collection))) continue;
      const docs = await db.collection(collection).find(PRODUCTION_READ_FILTER).toArray();
      const polluted = docs.filter((doc) => fields.some((field) => hasPollution(doc[field])));
      summary[collection] = polluted.length;
      for (const doc of polluted) {
        const pollutedFields = fields.filter((field) => hasPollution(doc[field]));
        await updateWithSnapshot(
          db,
          collection,
          { _id: doc._id, quarantined: { $ne: true } },
          {
            $set: {
              quarantined: true,
              quarantineReason: 'catalog-text-pollution',
              quarantineFields: pollutedFields,
              quarantineRunId: runId,
              isActive: false,
              isDeleted: true,
              status: 'deleted',
              deletedAt: new Date(),
              deletedBy: QUARANTINE_ACTOR,
            },
          },
          {
            sourceId: idString(doc._id),
            repairType: 'pollution-quarantine',
            details: { pollutedFields },
          }
        );
      }
    }
    return summary;
  }

  function buildGovernancePatch(doc, collection, validCategories) {
    const name = doc.displayName || doc.name || doc.canonicalName || doc.slug;
    if (!name || hasPollution(name)) return null;
    const patch = {};
    if (isMissing(doc.displayName)) patch.displayName = String(name).trim();
    if (isMissing(doc.canonicalName)) patch.canonicalName = normalizeName(name);
    if (isMissing(doc.slug)) patch.slug = slugify(name) || `catalog-${idString(doc._id)}`;
    if (!ALLOWED_STATUS.has(String(doc.status))) {
      const legacyStatus = String(doc.status || '').toLowerCase();
      patch.status = doc.isDeleted === true
        ? 'deleted'
        : legacyStatus === 'pending' || legacyStatus === 'rejected' || doc.isActive === false
          ? 'inactive'
          : 'live';
    }
    if (isMissing(doc.isDeleted)) patch.isDeleted = false;
    if (!Object.prototype.hasOwnProperty.call(doc, 'deletedAt')) patch.deletedAt = null;
    if (!Object.prototype.hasOwnProperty.call(doc, 'deletedBy')) patch.deletedBy = null;

    if ((collection === 'brands' || collection === 'models' || collection === 'servicetypes' || collection === 'spareparts') && !hasUsableArray(doc.categoryIds)) {
      const candidates = [];
      if (isObjectId(doc.categoryId)) candidates.push(toObjectId(doc.categoryId));
      const validCandidates = candidates.filter((id) => validCategories.has(idString(id)));
      if (validCandidates.length > 0) {
        patch.categoryIds = validCandidates;
      } else if (collection === 'servicetypes' || collection === 'spareparts') {
        patch.needsReview = true;
        patch.isActive = false;
        patch.status = 'inactive';
      }
    }

    return Object.keys(patch).length > 0 ? patch : null;
  }

  async function backfillGovernanceFields(db) {
    const validCategories = await validIdSet(db, 'categories');
    const summary = {};
    for (const collection of CATALOG_COLLECTIONS) {
      if (!(await collectionExists(db, collection))) continue;
      const docs = await db.collection(collection).find(PRODUCTION_READ_FILTER).toArray();
      let planned = 0;
      for (const doc of docs) {
        const patch = buildGovernancePatch(doc, collection, validCategories);
        if (!patch) continue;
        planned += 1;
        await updateWithSnapshot(
          db,
          collection,
          { _id: doc._id },
          { $set: patch },
          {
            sourceId: idString(doc._id),
            repairType: 'governance-field-backfill',
            details: { fields: Object.keys(patch) },
          }
        );
      }
      summary[collection] = planned;
    }
    return summary;
  }

  return { quarantinePollution, backfillGovernanceFields };
};
