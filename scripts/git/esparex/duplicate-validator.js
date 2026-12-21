#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { runStandalone, ROOT } = require('../shared');

const { newFindings } = require('./diff-scope');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');

function cloneIdentities(report) {
  const total = report.statistics?.total;
  if (!(total?.sources > 0) || !Array.isArray(report.duplicates) || report.duplicates.length !== total.clones ||
      !Number.isFinite(total.percentage) || (!total.clones && total.percentage !== 0)) {
    throw new Error('Incomplete jscpd scan');
  }
  return report.duplicates.map(({ firstFile, secondFile, fragment }) => {
    if (!firstFile?.name || !secondFile?.name || !fragment) throw new Error('Missing clone evidence');
    const hash = createHash('sha256').update(fragment.replace(/\r\n/g, '\n')).digest('hex');
    return [firstFile.name, secondFile.name].sort().join('|') + ':' + hash;
  }).sort();
}

const META = { id: 'DUP-001', name: 'Duplicate & Dead Code Baseline', version: '2.1.0', category: 'Architecture' };

function run(val) {
  // 1. AST / Import-Aware Orphan File Verification
  const SEARCH_DIRS = ['apps', 'backend', 'core', 'shared', 'packages'];
  const EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx'];

  function getAllFiles(dir, allFiles = []) {
    if (!fs.existsSync(dir)) return allFiles;
    const files = fs.readdirSync(dir);
    files.forEach(file => {
      if (file === 'node_modules' || file === 'dist' || file === 'coverage' || file === 'Pods' || file === 'build' || file === '.turbo' || file === '.git' || file.startsWith('.')) return;
      const name = path.join(dir, file);
      if (!fs.existsSync(name)) return;
      const stat = fs.lstatSync(name);
      if (stat.isSymbolicLink()) return;
      if (stat.isDirectory()) {
        getAllFiles(name, allFiles);
      } else {
        if (EXTENSIONS.includes(path.extname(file)) && !file.endsWith('.d.ts')) {
          allFiles.push(name);
        }
      }
    });
    return allFiles;
  }

  const allFiles = SEARCH_DIRS.flatMap(dir => getAllFiles(path.join(ROOT, dir)));

  // Distinguish production imports vs test-only imports
  const prodReferences = new Set();
  const testReferences = new Set();
  const IMPORT_PATTERN = /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?from\s+)?['"]([^'"]+)['"]|require\s*\(\s*['"]([^'"]+)['"]\s*\)|import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

  allFiles.forEach(file => {
    const relPath = path.relative(ROOT, file).replace(/\\/g, '/');
    const isTest = relPath.includes('__tests__') || relPath.includes('__mocks__') || relPath.endsWith('.spec.ts') || relPath.endsWith('.spec.tsx') || relPath.endsWith('.test.ts') || relPath.endsWith('.test.tsx') || relPath.includes('/tests/');
    try {
      const content = fs.readFileSync(file, 'utf8');
      let m;
      while ((m = IMPORT_PATTERN.exec(content)) !== null) {
        const spec = m[1] || m[2] || m[3];
        if (spec) {
          const base = path.basename(spec);
          const cleanBase = base.replace(/\.(ts|tsx|js|jsx)$/, '');
          if (isTest) {
            testReferences.add(spec);
            testReferences.add(base);
            testReferences.add(cleanBase);
          } else {
            prodReferences.add(spec);
            prodReferences.add(base);
            prodReferences.add(cleanBase);
          }
        }
      }
    } catch { /* ignore */ }
  });

  // Package metadata: only package.json is an authoritative root (never generated reports or lockfiles)
  const pkgPath = path.join(ROOT, 'package.json');
  if (fs.existsSync(pkgPath)) {
    try {
      const pkgContent = fs.readFileSync(pkgPath, 'utf8');
      allFiles.forEach(f => {
        const clean = path.basename(f).replace(/\.(ts|tsx|js|jsx)$/, '');
        if (pkgContent.includes(clean)) prodReferences.add(clean);
      });
    } catch { /* ignore */ }
  }

  // Next.js conventions
  const NEXTJS_CONVENTIONS = new Set([
    'not-found', 'error', 'global-error', 'loading',
    'layout', 'page', 'route', 'middleware', 'proxy', 'template',
    'default', 'instrumentation', 'opengraph-image', 'twitter-image',
    'sitemap', 'robots', 'manifest', 'sw'
  ]);

  // Known documented components and transitional candidates
  const KNOWN_ALLOWLIST = new Set([
    'FEFOEntitlementConsumptionEngine',
    'CatalogNotificationService',
    'listingTypeIntegrity',
    'chatPagination',
    'adminAudit.validator',
    'adminModeration.validator',
    'loadEnv',
    'mongoosePlugins',
    // P1-10: model registry is imported for side effects via `import './models/registry'`
    // in core/src/index.ts (mongoose model registration); the guard's import regex
    // does not detect bare side-effect imports in barrel context.
    'registry',
    // P1-10: listings application barrel is referenced by tests via jest.mock
    // (moduleNameMapper); prod code uses the root barrel instead.
    'application',
    // Phase 2a (P1-1) @deprecated re-export shims — intentionally unreferenced;
    // deleted in Phase 4 (DECISION-GATE §4). Remove from allowlist on deletion.
    // (MobileBottomNav, LoginMobileStep, HeaderDesktopActions, MobileHeaderTopBar
    // deleted in Phase 4; MobileAccountBottomNav retained — still imported by
    // navigation SSOT specs.)
    'MobileAccountBottomNav',
  ]);

  const orphans = [];
  allFiles.forEach(file => {
    const relPath = path.relative(ROOT, file).replace(/\\/g, '/');
    const fileName = path.basename(file);
    const cleanName = fileName.replace(/\.(ts|tsx|js|jsx)$/, '');
    const isTest = relPath.includes('__tests__') || relPath.includes('__mocks__') || relPath.endsWith('.spec.ts') || relPath.endsWith('.spec.tsx') || relPath.endsWith('.test.ts') || relPath.endsWith('.test.tsx') || relPath.includes('/tests/');
    const isScriptOrConfig = relPath.includes('scripts/') || relPath.includes('seeds/') || relPath.includes('cron/') || relPath.includes('migrations/') || relPath.includes('/jobs/') || relPath.includes('.eslintrc') || relPath.endsWith('config.ts') || relPath.endsWith('config.js') || relPath.endsWith('config.mjs') || relPath.endsWith('config.json') || relPath.endsWith('index.ts') || relPath.endsWith('index.tsx') || relPath.endsWith('index.js') || relPath.includes('App.tsx') || relPath.includes('smoke.ts') || relPath.includes('jest.setup');

    if (isTest || isScriptOrConfig) return;
    // Next resolves the client entry before hydration, without a source import.
    const clientEntry = /^apps\/[^/]+\/src\/instrumentation-client\.[jt]sx?$/.test(relPath)
      && fs.existsSync(path.resolve(path.dirname(file), '..', 'next.config.mjs'));
    if (NEXTJS_CONVENTIONS.has(cleanName) || clientEntry || KNOWN_ALLOWLIST.has(cleanName)) return;

    const hasProd = prodReferences.has(cleanName) || prodReferences.has(fileName);
    const hasTest = testReferences.has(cleanName) || testReferences.has(fileName);

    if (!hasProd) {
      if (hasTest) {
        orphans.push(`[TEST_ONLY_REF] ${relPath}`);
      } else {
        orphans.push(`[ZERO_REFS] ${relPath}`);
      }
    }
  });

  if (orphans.length > 0) {
    for (const orphan of orphans) {
      val.error(`Orphan/dead file detected: ${orphan}`);
    }
  } else {
    val.info('Zero orphan files detected (import/require dependency resolution verified)');
  }

  // Actions generates the report immediately before repo:gate. Local reports may be stale.
  const reportPath = path.join(ROOT, '.jscpd-report/jscpd-report.json');
  const baselinePath = path.join(ROOT, '.jscpd-baseline.json');
  try {
    if (process.env.GITHUB_ACTIONS !== 'true' || !fs.existsSync(reportPath)) {
      execFileSync('npm', ['run', 'guard:duplicate-code'], { cwd: ROOT, stdio: 'pipe' });
    }
    const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
    if (baseline.baselinePercentage !== 0) throw new Error('Expected zero unapproved duplication');
    const identities = cloneIdentities(JSON.parse(fs.readFileSync(reportPath, 'utf8')));
    const added = newFindings(identities, baseline.identities);
    if (added.length) {
      for (const id of added) val.error('New duplicate: ' + id);
    } else if (identities.length < baseline.identities.length) {
      if (process.argv.includes('--write-baseline')) {
        const next = { ...baseline, identities, lastUpdated: new Date().toISOString() };
        fs.writeFileSync(baselinePath, JSON.stringify(next, null, 2) + '\n');
      }
      val.error('Run duplicate-validator.js --write-baseline and commit the reduced identities.');
    } else {
      val.info('No new clones. Known clones: ' + identities.length);
    }
  } catch (error) {
    val.error('JSCPD validation failed: ' + error.message);
  }
}

if (require.main === module) {
  runStandalone(META, run);
}
module.exports = { meta: META, run, cloneIdentities };
