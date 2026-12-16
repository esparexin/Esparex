/**
 * Migration: master-data-full-repair
 *
 * Tracked migration wrapper for the Esparex master data repair pipeline.
 *
 * This migration records in the migrate-mongo changelog that the full
 * repair has been run, and executes the core idempotent structural fixes
 * directly (index creation, orphan flagging, screen-size normalization,
 * duplicate-brand detection) without requiring the standalone script.
 *
 * For a full audit report with --dry-run support, run the standalone
 * script instead:
 *
 *   node backend/scripts/master-data-full-repair.js --dry-run
 *   node backend/scripts/master-data-full-repair.js
 *
 * Reversibility:
 *   up()   — idempotent; safe to re-run.
 *   down() — records a rollback marker; data mutations are NOT reversed
 *            (use a point-in-time backup to fully restore a previous state).
 */

'use strict';

// ─── Canonical collection names ───────────────────────────────────────────────

const CANON = {
  categories:     'categories',
  brands:         'brands',
  models:         'models',
  spareparts:     'spareparts',
  sparepartTypes: 'spare_part_types',
  screensizes:    'screensizes',
};

/**
 * Legacy collection name → canonical name mappings that are safe
 * to attempt atomically (target must not already exist).
 */
const LEGACY_RENAMES = [
  { from: 'category',          to: CANON.categories  },
  { from: 'Category',          to: CANON.categories  },
  { from: 'CATEGORY',          to: CANON.categories  },
  { from: 'master_categories', to: CANON.categories  },
  { from: 'brand',             to: CANON.brands      },
  { from: 'Brand',             to: CANON.brands      },
  { from: 'BRAND',             to: CANON.brands      },
  { from: 'master_brands',     to: CANON.brands      },
  { from: 'spare_parts',       to: CANON.spareparts  },
  { from: 'spareParts',        to: CANON.spareparts  },
  { from: 'SparePart',         to: CANON.spareparts  },
  { from: 'sparepart',         to: CANON.spareparts  },
  { from: 'screen_sizes',      to: CANON.screensizes },
  { from: 'screenSize',        to: CANON.screensizes },
  { from: 'ScreenSize',        to: CANON.screensizes },
  { from: 'screen_size',       to: CANON.screensizes },
];

const repairBrands = require('./support/repairBrands');
const repairParts = require('./support/repairParts');
const activateCatalog = require('./support/activateCatalog');

/** Safely create an index; skip if already present; log any conflict warnings. */
async function ensureIndex(db, col, key, options) {
  const colExists = await db.listCollections({ name: col }, { nameOnly: true }).hasNext();
  if (!colExists) return;
  const existing = await db.collection(col).indexes();
  if (existing.some((idx) => idx.name === options.name)) return;
  try {
    await db.collection(col).createIndex(key, options);
    console.log(`[migration] Created index "${options.name}" on "${col}"`);
  } catch (err) {
    // E.g. conflicting index definition already present under a different name
    console.warn(`[migration] Skipped index "${options.name}": ${err.message}`);
  }
}

// ─── up() ─────────────────────────────────────────────────────────────────────

module.exports = {
  async up(db) {
    console.log('[migration] master-data-full-repair — starting …');

    // ── 1. Rename legacy collection names ────────────────────────────────────
    const colList   = await db.listCollections({}, { nameOnly: true }).toArray();
    const colNames  = new Set(colList.map((c) => c.name));

    for (const { from, to } of LEGACY_RENAMES) {
      if (!colNames.has(from)) continue;
      if (colNames.has(to)) {
        console.warn(
          `[migration] Cannot rename "${from}" → "${to}": ` +
          'canonical collection already exists — manual merge required.',
        );
        continue;
      }
      await db.renameCollection(from, to);
      console.log(`[migration] Renamed collection "${from}" → "${to}"`);
      colNames.delete(from);
      colNames.add(to);
    }

    await repairBrands(db, colNames, CANON);
    await repairParts(db, colNames, CANON);
    await activateCatalog(db, colNames, CANON);

    // ── 7. Ensure required compound indexes ──────────────────────────────────
    const indexDefs = [
      {
        col: CANON.brands,
        key: { categoryId: 1 },
        options: { name: 'brand_categoryId_idx', background: true },
      },
      {
        col: CANON.brands,
        key: { name: 1, categoryId: 1 },
        options: {
          name: 'brand_name_categoryId_text_idx',
          collation: { locale: 'en', strength: 2 },
          background: true,
        },
      },
      {
        col: CANON.spareparts,
        key: { brandId: 1 },
        options: { name: 'sparepart_brandId_idx', background: true },
      },
      {
        col: CANON.spareparts,
        key: { categories: 1 },
        options: { name: 'sparepart_categories_idx', background: true },
      },
      {
        col: CANON.spareparts,
        key: { categories: 1, isActive: 1 },
        options: { name: 'sparepart_categories_active_idx', background: true },
      },
      {
        col: CANON.categories,
        key: { slug: 1 },
        options: {
          name: 'category_slug_unique_idx',
          unique: true,
          background: true,
          partialFilterExpression: { isDeleted: { $ne: true } },
        },
      },
      {
        col: CANON.screensizes,
        key: { categoryId: 1, isActive: 1 },
        options: { name: 'screensize_categoryId_active_idx', background: true },
      },
      {
        col: CANON.models,
        key: { brandId: 1, categoryId: 1 },
        options: { name: 'model_brand_category_idx', background: true },
      },
    ];

    for (const { col, key, options } of indexDefs) {
      await ensureIndex(db, col, key, options);
    }

    console.log('[migration] master-data-full-repair — complete.');
  },

  // ─── down() ─────────────────────────────────────────────────────────────────
  //
  // Data mutations in up() (hierarchy repairs, de-duplication, normalization)
  // are not automatically reversible.  To fully undo this migration, restore
  // from a point-in-time backup taken before running up().
  //
  // The indexes created in up() ARE reversible and are dropped here.
  async down(db) {
    console.log('[migration] master-data-full-repair down() — dropping repair indexes …');

    const indexesToDrop = [
      { col: CANON.brands,      name: 'brand_categoryId_idx'              },
      { col: CANON.brands,      name: 'brand_name_categoryId_text_idx'    },
      { col: CANON.spareparts,  name: 'sparepart_brandId_idx'             },
      { col: CANON.spareparts,  name: 'sparepart_categories_idx'          },
      { col: CANON.spareparts,  name: 'sparepart_categories_active_idx'   },
      { col: CANON.categories,  name: 'category_slug_unique_idx'          },
      { col: CANON.screensizes, name: 'screensize_categoryId_active_idx'  },
      { col: CANON.models,      name: 'model_brand_category_idx'          },
    ];

    for (const { col, name } of indexesToDrop) {
      const colExists = await db
        .listCollections({ name: col }, { nameOnly: true })
        .hasNext();
      if (!colExists) continue;
      const indexes = await db.collection(col).indexes();
      if (!indexes.some((idx) => idx.name === name)) continue;
      try {
        await db.collection(col).dropIndex(name);
        console.log(`[migration] Dropped index "${name}" from "${col}"`);
      } catch (err) {
        console.warn(`[migration] Could not drop index "${name}": ${err.message}`);
      }
    }

    console.log(
      '[migration] down() complete. ' +
      'NOTE: data mutations (hierarchy repairs, de-duplication, normalization) ' +
      'were NOT reversed. Restore from backup if a full rollback is required.',
    );
  },
};
