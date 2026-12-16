'use strict';


module.exports = async function activateCatalog(db, colNames, CANON) {
  // ── 6. Activate valid records that are still marked isActive:false ─────────
  if (colNames.has(CANON.categories)) {
    const validCatIds = new Set(
      (
        await db
          .collection(CANON.categories)
          .find({ isDeleted: { $ne: true }, isActive: true })
          .project({ _id: 1 })
          .toArray()
      ).map((c) => c._id.toString()),
    );

    // Brands: status=active + valid categoryId → isActive:true
    if (colNames.has(CANON.brands)) {
      const toActivate = await db
        .collection(CANON.brands)
        .find({
          isDeleted:   { $ne: true },
          isActive:    false,
          status:      'active',
          needsReview: { $ne: true },
          categoryId:  { $exists: true, $ne: null },
        })
        .project({ _id: 1, categoryId: 1 })
        .toArray();

      const activateOps = toActivate
        .filter((b) => b.categoryId && validCatIds.has(b.categoryId.toString()))
        .map((b) => ({
          updateOne: { filter: { _id: b._id }, update: { $set: { isActive: true } } },
        }));

      if (activateOps.length) {
        await db.collection(CANON.brands).bulkWrite(activateOps, { ordered: false });
        console.log(`[migration] Activated ${activateOps.length} brand(s)`);
      }
    }

    // Spare parts: status=approved + valid categories → isActive:true
    if (colNames.has(CANON.spareparts)) {
      const toActivate = await db
        .collection(CANON.spareparts)
        .find({
          isDeleted:   { $ne: true },
          isActive:    false,
          status:      'approved',
          categories:  { $exists: true, $not: { $size: 0 } },
        })
        .project({ _id: 1, categories: 1 })
        .toArray();

      const activateOps = toActivate
        .filter((p) => (p.categories ?? []).some((id) => validCatIds.has(id.toString())))
        .map((p) => ({
          updateOne: { filter: { _id: p._id }, update: { $set: { isActive: true } } },
        }));

      if (activateOps.length) {
        await db.collection(CANON.spareparts).bulkWrite(activateOps, { ordered: false });
        console.log(`[migration] Activated ${activateOps.length} spare part(s)`);
      }
    }

    // Screen sizes: valid categoryId → isActive:true
    if (colNames.has(CANON.screensizes)) {
      const toActivate = await db
        .collection(CANON.screensizes)
        .find({ isDeleted: { $ne: true }, isActive: false })
        .project({ _id: 1, categoryId: 1 })
        .toArray();

      const activateOps = toActivate
        .filter((ss) => ss.categoryId && validCatIds.has(ss.categoryId.toString()))
        .map((ss) => ({
          updateOne: { filter: { _id: ss._id }, update: { $set: { isActive: true } } },
        }));

      if (activateOps.length) {
        await db.collection(CANON.screensizes).bulkWrite(activateOps, { ordered: false });
        console.log(`[migration] Activated ${activateOps.length} screen size(s)`);
      }
    }
  }
};
