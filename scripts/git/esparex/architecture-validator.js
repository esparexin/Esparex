#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { runStandalone, ROOT } = require('../shared');

const META = { id: 'ARCH-001', name: 'Architecture Compliance & Ownership Governance', version: '2.0.0', category: 'Architecture' };

const ts = require('typescript');
const { ownership } = require('../../../.agents/governance/CANONICAL_OWNERSHIP_REGISTRY.json');
const { workspaces } = require('../../../.agents/policy_engine/POLICY_ENGINE.json');
const roots = Object.entries(workspaces).map(([name, rule]) => [name, rule.path.replace(/\/\*\*$/, '')]);
const within = (file, dir) => file === dir || file.startsWith(dir + '/');

function verifyRegistry(registry) {
  for (const [name, dir] of roots) {
    if (require(path.join(ROOT, dir, 'package.json')).name !== name ||
        !Object.keys(registry).some(scope => within(scope, dir))) throw new Error('Missing workspace owner: ' + dir);
  }
  for (const [scope, rule] of Object.entries(registry)) {
    if (!rule.owner || !Array.isArray(rule.forbiddenImports) || !rule.forbiddenImports.length ||
        rule.forbiddenImports.some(name => !Object.hasOwn(workspaces, name))) {
      throw new Error('Invalid ownership rules: ' + scope);
    }
  }
}

function forbiddenImports(file, content) {
  const scopes = Object.entries(ownership).filter(([scope]) => within(file, scope));
  const errors = [];
  function check(specifier) {
    if (typeof specifier !== 'string') return;
    let target = specifier;
    if (specifier.startsWith('.')) {
      const resolved = path.posix.join(path.posix.dirname(file), specifier);
      const root = roots.find(([, dir]) => within(resolved, dir));
      if (!root) return;
      target = root[0] + resolved.slice(root[1].length);
    }
    if (/^@esparex\/[^/]+\/dist(?:\/|$)/.test(target) ||
        scopes.some(([, rule]) => rule.forbiddenImports.some(name => within(target, name)))) {
      errors.push(file + ' imports prohibited dependency ' + specifier);
    }
  }
  function visit(node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      if (node.moduleSpecifier) check(node.moduleSpecifier.text);
    } else if (ts.isCallExpression(node) &&
        (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
         (ts.isIdentifier(node.expression) && node.expression.text === 'require'))) {
      if (node.arguments.length && ts.isStringLiteralLike(node.arguments[0])) check(node.arguments[0].text);
    } else if (ts.isExternalModuleReference(node) && ts.isStringLiteral(node.expression)) {
      check(node.expression.text);
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
      check(node.argument.literal.text);
    }
    ts.forEachChild(node, visit);
  }
  visit(ts.createSourceFile(file, content, ts.ScriptTarget.Latest));
  return errors;
}

function run(val) {
  verifyRegistry(ownership);
  const SEARCH_DIRS = roots.map(([, dir]) => dir);

  function getTsFiles(dir, files = []) {
    if (!fs.existsSync(dir)) return files;
    const entries = fs.readdirSync(dir);
    for (const entry of entries) {
      if (entry === 'node_modules' || entry === 'dist' || entry === '.next' || entry === 'Pods' || entry === 'build' || entry.startsWith('.')) continue;
      const full = path.join(dir, entry);
      if (!fs.existsSync(full)) continue;
      const stat = fs.lstatSync(full);
      if (stat.isSymbolicLink()) continue;
      if (stat.isDirectory()) {
        getTsFiles(full, files);
      } else if (/\.(?:[cm]?[jt]s|[jt]sx)$/.test(entry) && !entry.endsWith('.d.ts')) {
        files.push(full);
      }
    }
    return files;
  }

  const allSourceFiles = SEARCH_DIRS.flatMap(d => getTsFiles(path.join(ROOT, d)));

  for (const file of allSourceFiles) {
    const relative = path.relative(ROOT, file).split(path.sep).join('/');
    for (const issue of forbiddenImports(relative, fs.readFileSync(file, 'utf8'))) val.error(issue);
  }

  // 2. GOV-006: API Layer Validation
  const appApiFiles = allSourceFiles.filter(f => f.includes('apps/') && (f.includes('/api/') || f.includes('/lib/api/')));
  const AUTHORIZED_CLIENT_FILES = ['adminClient.ts', 'client.ts', 'server.ts', 'route.ts', 'apiClient.ts'];

  for (const file of appApiFiles) {
    const filename = path.basename(file);
    if (AUTHORIZED_CLIENT_FILES.includes(filename)) continue;

    const relPath = path.relative(ROOT, file);
    const content = fs.readFileSync(file, 'utf-8');
    if (content.includes('axios.create(') || (content.includes('fetch(') && !content.includes('apiClient') && !content.includes('getMe') && !content.includes('userListingQueryAPI'))) {
      val.warning(`API Layer Warning: ${relPath} contains raw HTTP client instantiation. Prefer canonical API clients from @esparex/contracts or @esparex/shared.`);
    }
  }

  // 3. GOV-007: Hook Consolidation Validation
  const hookFiles = allSourceFiles.filter(f => path.basename(f).startsWith('use'));
  const hookNameMap = new Map();
  for (const file of hookFiles) {
    const hookName = path.basename(file, path.extname(file));
    const relPath = path.relative(ROOT, file);
    
    const normalizedFamily = hookName.replace(/(Modal|Dialog|Popup)/g, 'Overlay');
    if (normalizedFamily.includes('Overlay') && hookNameMap.has(normalizedFamily)) {
      const existing = hookNameMap.get(normalizedFamily);
      if (existing !== relPath && (relPath.includes('apps/') && existing.includes('apps/'))) {
        val.warning(`Hook Consolidation: "${hookName}" in ${relPath} is functionally similar to "${path.basename(existing)}" in ${existing}. Consider consolidating into @esparex/ui.`);
      }
    } else if (normalizedFamily.includes('Overlay')) {
      hookNameMap.set(normalizedFamily, relPath);
    }
  }

  // 4. ARCH-PORT: Domain Repository Port Type Safety Validation
  const portFiles = allSourceFiles.filter(f => f.includes('core/src/domains/') && f.endsWith('Port.ts'));
  for (const file of portFiles) {
    const relPath = path.relative(ROOT, file);
    const content = fs.readFileSync(file, 'utf-8');
    const looseTypeRe = /:\s*any\b|<\s*any\s*>|Promise<\s*any\s*>|any\[\]/g;
    const matches = content.match(looseTypeRe);
    if (matches && matches.length > 0) {
      val.error(`Domain Port Type Safety Violation: "${relPath}" contains loose type annotations (${matches.join(', ')}). Domain repository ports must be strongly typed.`);
    }
  }

  val.info('Architecture compliance, package ownership boundaries, canonical registry, and domain port types verified');
}

if (require.main === module) {
  runStandalone(META, run);
}
module.exports = { meta: META, run, forbiddenImports, verifyRegistry };
