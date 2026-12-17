#!/usr/bin/env node

/**
 * 🛡️ Esparex UI Architecture Guard — Phase 5B
 *
 * Enforces the Single-Instance Responsive Architecture governance rules:
 *
 * ERROR (exit code 1 — blocks commit/CI):
 *   1. Nested PageContainer/Container elements in the same component tree
 *   2. Parallel responsive DOM subtrees (lg:hidden + hidden lg:flex/grid on sibling elements)
 *   3. Multiple <h1> elements in the same file
 *   4. Hardcoded hex colors in .tsx files (outside CSS files and tokens)
 *
 * WARNING (non-blocking, informational):
 *   5. Native <button> elements that could be replaced by <Button> from @esparex/ui
 *   6. Direct inline style attributes with color values
 *
 * EXCEPTIONS:
 *   Any line containing the comment /* ui-guard-ignore: <rule> [Justification] * / is exempt
 *   from that specific rule.
 *
 * Usage:
 *   node scripts/guard-ui-architecture.mjs
 *   node scripts/guard-ui-architecture.mjs --warn-only   (treat errors as warnings)
 *   node scripts/guard-ui-architecture.mjs --path apps/web/src/components/user
 */

const fs = require("fs");
const path = require("path");

// ─── CLI Flags ────────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const WARN_ONLY = args.includes("--warn-only");
const SCOPE_ARG = args.find((a) => a.startsWith("--path="));
// Scan roots cover all UI layers (web + admin + canonical primitives).
// Per user governance decision, admin stays covered: the 4 raw admin modals
// were portalized in Phase 5, so multi-scope is green and blocks regressions.
const SCAN_ROOTS = SCOPE_ARG
  ? [path.resolve(process.cwd(), SCOPE_ARG.replace("--path=", ""))]
  : [
      path.resolve(__dirname, "..", "apps", "web", "src"),
      path.resolve(__dirname, "..", "apps", "admin", "src"),
      path.resolve(__dirname, "..", "packages", "ui", "src"),
    ];

const { RULES, detectViewportAffix, detectViewportPairs, VIEWPORT_AFFIXES } = require('./ui-architecture-rules');
const { auditFile } = require('./ui-file-audit');
const NATIVE_BUTTON_BASELINE = 257; // web + admin scope (was 138 web-only)
const LUCIDE_DIRECT_IMPORT_BASELINE = 0;
const RAW_INLINE_SVG_BASELINE = 0;

function walk(dir, collected = []) {
  if (!fs.existsSync(dir)) return collected;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (["node_modules", ".next", "dist", "coverage", "__tests__"].includes(entry.name)) continue;
      walk(full, collected);
    } else if (entry.isFile() && (full.endsWith(".tsx") || full.endsWith(".jsx"))) {
      collected.push(full);
    }
  }
  return collected;
}

// ─── Audit ────────────────────────────────────────────────────────────────────

// ─── Run ──────────────────────────────────────────────────────────────────────

function run() {
  const files = SCAN_ROOTS.flatMap((root) => walk(root));
  const allViolations = [];

  for (const file of files) {
    const v = auditFile(file);
    allViolations.push(...v);
  }

  // DECISION-GATE C-6: pair detection. A viewport affix recorded by auditFile is
  // only a blocking error when the file forms a split pair in its directory;
  // lone affixes (e.g. MobileNavDrawer, PersonalProfileMobileVisibilitySection)
  // are demoted to non-blocking warnings.
  const pairedFiles = detectViewportPairs(files);
  const repoRoot = path.resolve(__dirname, '..');
  for (const v of allViolations) {
    if (v.rule.id === RULES.VIEWPORT_COMPONENT_FORBIDDEN.id) {
      const abs = path.resolve(repoRoot, v.file);
      if (!pairedFiles.has(abs)) {
        v.rule = { ...v.rule, severity: 'warning' };
        v.content += ' (lone affix — no split pair detected; warning only)';
      }
    }
  }

  const errors = allViolations.filter((v) => v.rule.severity === "error");
  const warnings = allViolations.filter((v) => v.rule.severity === "warning");

  // Ratchet checks
  const nativeButtonCount = allViolations.filter((v) => v.rule.id === RULES.NATIVE_BUTTON.id).length;
  if (nativeButtonCount > NATIVE_BUTTON_BASELINE) {
    errors.push({
      rule: {
        id: "native-button-ratchet",
        severity: "error",
        description: `Native <button> count (${nativeButtonCount}) exceeds baseline (${NATIVE_BUTTON_BASELINE}). Use @esparex/ui Button primitive.`,
      },
      file: "apps/web",
      line: 0,
      content: `Current: ${nativeButtonCount}, Baseline: ${NATIVE_BUTTON_BASELINE}`,
    });
  }

  const lucideImportCount = allViolations.filter((v) => v.rule.id === RULES.LUCIDE_DIRECT_IMPORT.id).length;
  if (lucideImportCount > LUCIDE_DIRECT_IMPORT_BASELINE) {
    errors.push({
      rule: {
        id: "lucide-import-ratchet",
        severity: "error",
        description: `Direct 'lucide-react' imports count (${lucideImportCount}) exceeds baseline (${LUCIDE_DIRECT_IMPORT_BASELINE}). Import from @esparex/ui.`,
      },
      file: "apps/web",
      line: 0,
      content: `Current: ${lucideImportCount}, Baseline: ${LUCIDE_DIRECT_IMPORT_BASELINE}`,
    });
  }

  const rawSvgCount = allViolations.filter((v) => v.rule.id === RULES.RAW_INLINE_SVG.id).length;
  if (rawSvgCount > RAW_INLINE_SVG_BASELINE) {
    errors.push({
      rule: {
        id: "raw-svg-ratchet",
        severity: "error",
        description: `Raw inline <svg> count (${rawSvgCount}) exceeds baseline (${RAW_INLINE_SVG_BASELINE}). Use @esparex/ui icons.`,
      },
      file: "apps/web",
      line: 0,
      content: `Current: ${rawSvgCount}, Baseline: ${RAW_INLINE_SVG_BASELINE}`,
    });
  }

  // ── Print report ──────────────────────────────────────────────────────────
  const scannedLabel = SCOPE_ARG
    ? path.relative(process.cwd(), SCAN_ROOTS[0]) || "."
    : SCAN_ROOTS.map((r) => path.relative(process.cwd(), r) || ".").join(", ");
  console.log(`\n🛡️  Esparex UI Architecture Guard`);
  console.log(`   Scanned: ${files.length} TSX/JSX files in ${scannedLabel}`);
  console.log(`   Errors:   ${errors.length}`);
  console.log(`   Warnings: ${warnings.length}\n`);

  if (errors.length > 0) {
    console.error("❌ Architecture Violations (Errors)\n");
    for (const v of errors) {
      console.error(`  [${v.rule.id}] ${v.file}:${v.line}`);
      console.error(`    ${v.rule.description}`);
      console.error(`    → ${v.content}\n`);
    }
    if (!WARN_ONLY) {
      console.error("To suppress a specific rule on a specific line, add:");
      console.error("  {/* ui-guard-ignore: <rule-id> [Justification] */}\n");
    }
  }

  if (warnings.length > 0) {
    console.warn("⚠️  Architecture Warnings\n");
    for (const v of warnings) {
      console.warn(`  [${v.rule.id}] ${v.file}:${v.line}`);
      console.warn(`    → ${v.content}`);
    }
    console.warn("");
  }

  if (errors.length === 0 && warnings.length === 0) {
    console.log("✅ UI Architecture Guard Passed — 0 violations found.");
  } else if (errors.length === 0) {
    console.log(`✅ UI Architecture Guard Passed — ${warnings.length} warning(s) (non-blocking).`);
  }

  if (errors.length > 0 && !WARN_ONLY) {
    process.exit(1);
  }
}

if (require.main === module) {
  run();
}

module.exports = { auditFile, RULES, detectViewportAffix, detectViewportPairs, VIEWPORT_AFFIXES };
