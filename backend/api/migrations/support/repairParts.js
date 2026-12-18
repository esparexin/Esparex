'use strict';

function parseInches(raw) {
  if (!raw) return null;
  const s = String(raw)
    .toLowerCase()
    .replace(/["']/g, '')
    .replace(/\s*(inches?|in)\b/g, '')
    .trim();
  const n = parseFloat(s);
  return isNaN(n) ? null : n;
}

function canonicalSize(inches) {
  return `${inches}"`;
}


module.exports = async function repairParts(db, colNames, CANON) {
  // ── 4. Repair spare parts with empty/missing categories array ──────────────
  if (colNames.has(CANON.spareparts) && colNames.has(CANON.brands)) {
    const validCatIds = new Set(
      (
        await db
          .collection(CANON.categories)
          .find({ isDeleted: { $ne: true }, isActive: true })
          .project({ _id: 1 })
          .toArray()
      ).map((c) => c._id.toString()),
    );

    const brandCatMap = new Map(
      (
        await db
          .collection(CANON.brands)
          .find({
            isDeleted:  { $ne: true },
            isActive:   true,
            categoryId: { $exists: true, $ne: null },
          })
          .project({ _id: 1, categoryId: 1 })
          .toArray()
      ).map((b) => [b._id.toString(), b.categoryId]),
    );

    const emptyParts = await db
      .collection(CANON.spareparts)
      .find({
        isDeleted: { $ne: true },
        $or: [
          { categories: { $exists: false } },
          { categories: null },
          { categories: { $size: 0 } },
        ],
      })
      .toArray();

    const repairOps = [];
    const orphanOps = [];

    for (const part of emptyParts) {
      const derivedCatId = part.brandId
        ? (brandCatMap.get(part.brandId.toString()) ?? null)
        : null;

      if (derivedCatId && validCatIds.has(derivedCatId.toString())) {
        repairOps.push({
          updateOne: {
            filter: { _id: part._id },
            update: { $set: { categories: [derivedCatId] } },
          },
        });
      } else {
        orphanOps.push({
          updateOne: {
            filter: { _id: part._id },
            update: { $set: { isActive: false, categories: [] } },
          },
        });
      }
    }

    // Also prune stale category references from existing parts
    const allParts = await db
      .collection(CANON.spareparts)
      .find({
        isDeleted:  { $ne: true },
        categories: { $exists: true, $not: { $size: 0 } },
      })
      .project({ _id: 1, categories: 1 })
      .toArray();

    const pruneOps = [];
    for (const part of allParts) {
      const cats      = part.categories ?? [];
      const validCats = cats.filter((id) => id && validCatIds.has(id.toString()));
      if (validCats.length === cats.length) continue;
      if (validCats.length === 0) {
        orphanOps.push({
          updateOne: {
            filter: { _id: part._id },
            update: { $set: { isActive: false, categories: [] } },
          },
        });
      } else {
        pruneOps.push({
          updateOne: {
            filter: { _id: part._id },
            update: { $set: { categories: validCats } },
          },
        });
      }
    }

    if (repairOps.length) {
      await db.collection(CANON.spareparts).bulkWrite(repairOps, { ordered: false });
    }
    if (pruneOps.length) {
      await db.collection(CANON.spareparts).bulkWrite(pruneOps, { ordered: false });
    }
    if (orphanOps.length) {
      await db.collection(CANON.spareparts).bulkWrite(orphanOps, { ordered: false });
    }
    console.log(
      `[migration] Spare parts: repaired=${repairOps.length}, ` +
      `pruned=${pruneOps.length}, orphaned=${orphanOps.length}`,
    );
  }

  // ── 5. Normalize screen size string formats ───────────────────────────────
  if (colNames.has(CANON.screensizes)) {
    const screensizes = await db
      .collection(CANON.screensizes)
      .find({ isDeleted: { $ne: true } })
      .toArray();

    const normalizeOps = [];
    for (const ss of screensizes) {
      const inches = parseInches(ss.size);
      if (inches === undefined) continue;
      const canonical  = canonicalSize(inches);
      const needsSize  = ss.size !== canonical;
      const needsValue = ss.value == undefined || ss.value !== inches;
      const needsName  = !ss.name || ss.name.trim() === '';
      if (!needsSize && !needsValue && !needsName) continue;
      const $set = {};
      if (needsSize)  $set.size  = canonical;
      if (needsValue) $set.value = inches;
      if (needsName)  $set.name  = canonical;
      normalizeOps.push({
        updateOne: { filter: { _id: ss._id }, update: { $set } },
      });
    }

    if (normalizeOps.length) {
      await db
        .collection(CANON.screensizes)
        .bulkWrite(normalizeOps, { ordered: false });
    }
    console.log(`[migration] Screen sizes normalized: ${normalizeOps.length}`);
  }
};
