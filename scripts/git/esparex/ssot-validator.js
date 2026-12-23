#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { runStandalone, ROOT } = require('../shared');

const META = { id: 'SSOT-001', name: 'SSOT & Canonical Ownership', version: '2.0.0', category: 'Architecture' };

function run(val) {
  // 1. Dynamic Canonical Symbol Discovery from Package Boundaries
  // Scans packages/*, shared/, core/ for exported symbols to dynamically determine canonical ownership
  const { workspaces } = require('../../../.agents/policy_engine/POLICY_ENGINE.json');
  const { prohibitedDirectories } = require('../../../.agents/governance/CANONICAL_OWNERSHIP_REGISTRY.json');
  const PACKAGE_DIRS = Object.entries(workspaces)
    .filter(([, rule]) => /^(packages|shared|core)\//.test(rule.path))
    .map(([name, rule]) => ({ name, dir: rule.path.split('/**')[0] + '/src' }));

  const canonicalSymbolMap = new Map(); // symbol -> packageName

  function scanExports(dir, packageName) {
    const fullDir = path.join(ROOT, dir);
    if (!fs.existsSync(fullDir)) return;

    function getFiles(current) {
      let results = [];
      const list = fs.readdirSync(current);
      for (const item of list) {
        const p = path.join(current, item);
        const stat = fs.statSync(p);
        if (stat.isDirectory()) {
          if (item !== 'node_modules' && item !== 'dist' && !item.startsWith('.')) {
            results = results.concat(getFiles(p));
          }
        } else if (/\.(ts|tsx)$/.test(item) && !item.endsWith('.d.ts')) {
          results.push(p);
        }
      }
      return results;
    }

    const files = getFiles(fullDir);
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf-8');
      const matches = content.matchAll(/^export\s+(?:const|function|class|interface|type|enum)\s+(\w+)/gm);
      for (const m of matches) {
        const symbol = m[1];
        if (!canonicalSymbolMap.has(symbol)) {
          canonicalSymbolMap.set(symbol, packageName);
        }
      }
    }
  }

  for (const pkg of PACKAGE_DIRS) {
    scanExports(pkg.dir, pkg.name);
  }

  // 2. Import & Ownership Analysis in Applications (apps/web, apps/admin)
  const appDirs = ['apps/web/src', 'apps/admin/src'];
  for (const appDir of appDirs) {
    const fullDir = path.join(ROOT, appDir);
    if (!fs.existsSync(fullDir)) continue;

    function checkAppFiles(current) {
      const list = fs.readdirSync(current);
      for (const item of list) {
        const p = path.join(current, item);
        const stat = fs.statSync(p);
        if (stat.isDirectory()) {
          if (item !== 'node_modules' && item !== '.next' && !item.startsWith('.')) {
            checkAppFiles(p);
          }
        } else if (/\.(ts|tsx)$/.test(item) && !item.endsWith('.d.ts')) {
          const content = fs.readFileSync(p, 'utf-8');
          const relPath = path.relative(ROOT, p);

          // Rule C: Prohibit application-local icon registry (Icons SSOT is @esparex/ui)
          if (relPath.includes('/icons/IconRegistry') || /\/src\/icons\//.test(relPath)) {
            val.error(`Icon SSOT Violation: ${relPath} detected. Icons must be imported from @esparex/ui.`);
          }

          // Rule D: Location Display SSOT Guard — Ban local locationLabels / formatters in apps
          if (relPath.includes('locationLabels') || (relPath.includes('/location/') && /formatLocation\.(ts|tsx)$/.test(relPath))) {
            val.error(`Location SSOT Violation: ${relPath} detected. Location display formatting must be consumed from @esparex/shared.`);
          }

          // Rule E: Alien Global Bridge Guard — Prohibit arbitrary window.__* or global.__* state attachments
          const windowGlobalMatches = content.matchAll(/window\.__(\w+)\s*=/g);
          const ALLOWED_WINDOW_GLOBALS = new Set(['esparex_notify', 'esparex_emitPopup']);
          for (const match of windowGlobalMatches) {
            const globalProp = match[1];
            if (!ALLOWED_WINDOW_GLOBALS.has(globalProp)) {
              val.error(`Alien Architecture Violation: ${relPath} attaches unauthorized "window.__${globalProp}". Ad-hoc global state bridges are prohibited; use React Context or canonical package SSOT.`);
            }
          }

          // Rule F: Duplicate UI Timer Extraction Guard — UI components must derive cooldowns from contracts, not regex error matching
          if (relPath.includes('/components/') && /match\(\s*\/.*(?:\\d\{1,2\}:\\d\{2\}|\b(?:in\s+)?\\d+\s*s(?:ec)?).*\/[a-z]*\)/i.test(content)) {
            val.error(`Semantic SSOT Violation: ${relPath} performs regex cooldown parsing on error messages. Cooldown timers must be derived from structured API contracts (e.g. retryAfterMs).`);
          }

          // Rule B: Dynamic Canonical Ownership & Import Resolution
          // Check if app file exports a local symbol that collides with a canonical package symbol
          const localExports = content.matchAll(/^export\s+(?:const|function|class|interface|type|enum)\s+(\w+)/gm);
          for (const exp of localExports) {
            const sym = exp[1];
            if (canonicalSymbolMap.has(sym)) {
              const canonicalOwner = canonicalSymbolMap.get(sym);
              // Allow local wrapper if file explicitly imports canonical symbol or contract/shared package, or is in page/route entry point, or if app is admin decoupled from backend core
              const importsCanonical =
                content.includes(`from "${canonicalOwner}"`) ||
                content.includes(`from '${canonicalOwner}'`) ||
                content.includes(`from "@esparex/contracts"`) ||
                content.includes(`from '@esparex/contracts'`) ||
                content.includes(`from "@esparex/shared"`) ||
                content.includes(`from '@esparex/shared'`) ||
                (relPath.startsWith('apps/admin/') && canonicalOwner === '@esparex/core');

              if (!importsCanonical && !relPath.includes('/app/') && !relPath.includes('/pages/')) {
                val.error(`Canonical Ownership Violation: "${sym}" in ${relPath} re-declares a canonical symbol owned by ${canonicalOwner}. Import from ${canonicalOwner} instead of declaring a local copy.`);
              }
            }
          }
        }
      }
    }
    checkAppFiles(fullDir);
  }

  // 3. Structural Directory & Legacy Namespace Enforcement
  for (const [dir, reason] of Object.entries(prohibitedDirectories)) {
    if (fs.existsSync(path.join(ROOT, dir))) val.error(dir + ' ' + reason);
  }

  // 4. Legacy Core Services and Models Ratchet (ADR-008 DDD Migration)
  const CORE_SERVICES_DIR = path.join(ROOT, 'core/src/services');
  const CORE_MODELS_DIR = path.join(ROOT, 'core/src/models');
  let MAX_MODELS_COUNT = 62;

  function countSourceFiles(dir) {
    if (!fs.existsSync(dir)) return 0;
    let count = 0;
    function walk(d) {
      for (const item of fs.readdirSync(d)) {
        const p = path.join(d, item);
        const stat = fs.statSync(p);
        if (stat.isDirectory()) {
          if (item !== 'node_modules' && !item.startsWith('.')) walk(p);
        } else if (/\.(ts|tsx)$/.test(item) && !item.endsWith('.d.ts')) {
          count++;
        }
      }
    }
    walk(dir);
    return count;
  }

  const currentServicesCount = countSourceFiles(CORE_SERVICES_DIR);
  if (currentServicesCount > 0) {
    val.error(`DDD Migration Violation: core/src/services contains ${currentServicesCount} files. New services must be created within their bounded context under core/src/domains/<context>/ per ADR-008.`);
  }

  const currentModelsCount = countSourceFiles(CORE_MODELS_DIR);
  if (currentModelsCount > MAX_MODELS_COUNT) {
    val.error(`DDD Migration Violation: core/src/models contains ${currentModelsCount} files (max allowed: ${MAX_MODELS_COUNT}). New models must be created as repository adapters in core/src/adapters/outbound/persistence/ per ADR-008 Sprint 3.`);
  } else if (currentModelsCount < MAX_MODELS_COUNT) {
    try {
      const selfContent = fs.readFileSync(__filename, 'utf-8');
      const updated = selfContent.replace(
        new RegExp(`let MAX_MODELS_COUNT = ${MAX_MODELS_COUNT};`),
        `let MAX_MODELS_COUNT = ${currentModelsCount};`
      );
      if (updated !== selfContent) {
        fs.writeFileSync(__filename, updated, 'utf-8');
        val.info(`SSOT Ratchet Lowered: core/src/models limit lowered from ${MAX_MODELS_COUNT} to ${currentModelsCount}`);
        MAX_MODELS_COUNT = currentModelsCount;
      }
    } catch {
      val.info(`SSOT Ratchet improved: core/src/models count reduced to ${currentModelsCount}`);
    }
  }

  val.info('Dynamic canonical ownership, structural directory boundaries, and DDD migration ratchets verified');
}

if (require.main === module) {
  runStandalone(META, run);
}
module.exports = { meta: META, run };
