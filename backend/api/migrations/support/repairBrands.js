'use strict';

function toSlug(name) {
  return String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

module.exports = async function repairBrands(db, colNames, CANON) {
  // ── 2. Repair brand → category hierarchy (null categoryId) ───────────────
  if (colNames.has(CANON.categories) && colNames.has(CANON.brands)) {
    const categories = await db
      .collection(CANON.categories)
      .find({ isDeleted: { $ne: true }, isActive: true })
      .project({ _id: 1, name: 1, slug: 1 })
      .toArray();

    const catByName = new Map(categories.map((c) => [c.name.toLowerCase().trim(), c._id]));
    const catBySlug = new Map(categories.map((c) => [c.slug, c._id]));

    const orphanBrands = await db
      .collection(CANON.brands)
      .find({
        isDeleted: { $ne: true },
        $or: [{ categoryId: null }, { categoryId: { $exists: false } }],
      })
      .toArray();

    let repairedBrands = 0;
    let orphanedBrands = 0;
    const repairOps   = [];
    const orphanOps   = [];

    for (const brand of orphanBrands) {
      const nameLower  = (brand.name ?? '').toLowerCase().trim();
      const matchedId  =
        catByName.get(nameLower) ??
        catBySlug.get(toSlug(brand.name ?? '')) ??
        null;

      if (matchedId) {
        repairOps.push({
          updateOne: {
            filter: { _id: brand._id },
            update: { $set: { categoryId: matchedId, needsReview: false } },
          },
        });
        repairedBrands++;
      } else {
        orphanOps.push({
          updateOne: {
            filter: { _id: brand._id },
            update: { $set: { isActive: false, needsReview: true } },
          },
        });
        orphanedBrands++;
      }
    }

    if (repairOps.length) {
      await db.collection(CANON.brands).bulkWrite(repairOps, { ordered: false });
    }
    if (orphanOps.length) {
      await db.collection(CANON.brands).bulkWrite(orphanOps, { ordered: false });
    }
    console.log(
      `[migration] Brand hierarchy: repaired=${repairedBrands}, orphaned=${orphanedBrands}`,
    );
  }

  // ── 3. Merge duplicate brand names (case-insensitive, per categoryId) ────
  if (colNames.has(CANON.brands)) {
    const duplicateGroups = await db
      .collection(CANON.brands)
      .aggregate([
        {
          $match: {
            isDeleted: { $ne: true },
            categoryId: { $exists: true, $ne: null },
          },
        },
        {
          $group: {
            _id: {
              nameLower: { $toLower: { $trim: { input: '$name' } } },
              categoryId: '$categoryId',
            },
            docs: {
              $push: { id: '$_id', name: '$name', createdAt: '$createdAt' },
            },
            count: { $sum: 1 },
          },
        },
        { $match: { count: { $gt: 1 } } },
      ])
      .toArray();

    let mergedCount = 0;
    for (const group of duplicateGroups) {
      const sorted    = group.docs.sort((a, b) => {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return ta - tb;
      });
      const canonical = sorted[0];
      const dupes     = sorted.slice(1);

      for (const dupe of dupes) {
        await db
          .collection(CANON.models)
          .updateMany({ brandId: dupe.id }, { $set: { brandId: canonical.id } });

        await db
          .collection(CANON.spareparts)
          .updateMany({ brandId: dupe.id }, { $set: { brandId: canonical.id } });

        await db
          .collection(CANON.screensizes)
          .updateMany({ brandId: dupe.id }, { $set: { brandId: canonical.id } });

        await db.collection(CANON.brands).updateOne(
          { _id: dupe.id },
          {
            $set: {
              isDeleted:       true,
              deletedAt:       new Date(),
              isActive:        false,
              status:          'rejected',
              rejectionReason: `Duplicate — merged into brand ${canonical.id} (${canonical.name})`,
            },
          },
        );
        mergedCount++;
      }
    }
    console.log(
      `[migration] Duplicate brands: groups=${duplicateGroups.length}, merged=${mergedCount}`,
    );
  }
};
