#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { runStandalone, ROOT } = require('../shared');

const META = { id: 'CONTRACT-001', name: 'Contract Validation', version: '1.0.0', category: 'Architecture' };

function getAllWorkspacePackages() {
  const rootPkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'));
  const result = {};

  function resolveGlob(pattern) {
    const parts = pattern.split(/[\\/]/);
    function walk(base, idx) {
      if (idx === parts.length) {
        if (fs.existsSync(base) && fs.statSync(base).isDirectory()) {
          const p = path.join(base, 'package.json');
          if (fs.existsSync(p)) {
            const pkg = JSON.parse(fs.readFileSync(p, 'utf-8'));
            if (pkg.name) result[pkg.name] = p;
          }
        }
        return;
      }
      const part = parts[idx];
      if (part === '*') {
        let entries;
        try { entries = fs.readdirSync(base, { withFileTypes: true }); } catch { return; }
        for (const entry of entries) {
          if (entry.isDirectory() && !entry.name.startsWith('.')) {
            walk(path.join(base, entry.name), idx + 1);
          }
        }
      } else {
        walk(path.join(base, part), idx + 1);
      }
    }
    walk(ROOT, 0);
  }

  for (const pat of (rootPkg.workspaces || [])) resolveGlob(pat);
  return result;
}

const driverOptions = 'core/src/config/db/driver-options.json';

// Trace the options argument, not just the presence of an import. Only a
// disconnected Mongoose handle may omit it. Unknown later spreads can override it.
function mongoViolations(file, text) {
  const ts = require('typescript');
  const src = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const options = new Map();
  const errors = [];
  function canonical(specifier) {
    return ts.isStringLiteral(specifier) &&
      path.resolve(ROOT, path.dirname(file), specifier.text) === path.resolve(ROOT, driverOptions);
  }
  function bound(node, seen = new Set()) {
    if (!node || seen.has(node)) return false;
    seen.add(node);
    if (ts.isIdentifier(node)) {
      const value = options.get(node.text);
      return value === true || bound(value, seen);
    }
    if (ts.isCallExpression(node) && node.expression.getText(src) === 'require') {
      return !!node.arguments[0] && canonical(node.arguments[0]);
    }
    if (!ts.isObjectLiteralExpression(node)) return false;
    let valid = false;
    for (const property of node.properties) {
      if (ts.isSpreadAssignment(property)) valid = bound(property.expression, new Set(seen));
      else if (ts.isComputedPropertyName(property.name) || property.name.text === 'ignoreUndefined') valid = false;
    }
    return valid;
  }
  function visit(node) {
    if (ts.isImportDeclaration(node) && node.importClause?.name && canonical(node.moduleSpecifier)) {
      options.set(node.importClause.name.text, true);
    }
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
      options.set(node.name.text, node.initializer);
    }
    if (ts.isNewExpression(node) || ts.isCallExpression(node)) {
      const target = node.expression.getText(src);
      const args = node.arguments || [];
      if ((target === 'MongoClient' || target === 'mongoose.connect' ||
          (target === 'mongoose.createConnection' && args.length)) && !bound(args[1])) {
        errors.push(`${file}:${src.getLineAndCharacterOfPosition(node.getStart(src)).line + 1} use ${driverOptions} without overrides`);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(src);
  return errors;
}

function checkMongoConnections(val) {
  if (JSON.parse(fs.readFileSync(path.join(ROOT, driverOptions), 'utf8')).ignoreUndefined !== true) {
    val.error(`${driverOptions} must enable ignoreUndefined`);
  }
  const files = require('node:child_process').execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  for (const file of files.split('\0')) {
    if (!/\.[cm]?[jt]sx?$/.test(file) || /(__tests__|\.(test|spec)\.)/.test(file)) continue;
    const source = path.join(ROOT, file);
    if (!fs.existsSync(source)) continue;
    const text = fs.readFileSync(source, 'utf8');
    if (!/MongoClient|mongoose\s*\.\s*(connect|createConnection)/.test(text)) continue;
    for (const error of mongoViolations(file, text)) val.error(error);
  }
}

function run(val) {
  checkMongoConnections(val);
  // DECISION-GATE C-4: staged diff in pre-commit, merge-base diff in CI
  // (CI checkouts have no staged index — --cached would be vacuous).
  const { getChangedFiles } = require('./diff-scope');
  const { files: changedFiles, scope } = getChangedFiles(ROOT);

  const stagedPkgFiles = changedFiles.filter(f => f.endsWith('package.json'));
  if (stagedPkgFiles.length === 0) {
    val.info(`Contract validation: no package.json changes in scope (${scope})`);
    return;
  }

  const workspacePkgs = getAllWorkspacePackages();
  const nameCounts = {};
  for (const [name] of Object.entries(workspacePkgs)) {
    nameCounts[name] = (nameCounts[name] || 0) + 1;
  }

  for (const [name, count] of Object.entries(nameCounts)) {
    if (count > 1) {
      val.error(`Package name "${name}" defined ${count} times in workspace.`);
    }
  }

  for (const file of stagedPkgFiles) {
    const fullPath = path.join(ROOT, file);
    if (!fs.existsSync(fullPath)) continue;
    const pkg = JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
    const allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
    for (const [dep, ver] of Object.entries(allDeps)) {
      if (ver === '*' || ver === 'workspace:*' || ver.startsWith('workspace:')) {
        if (!workspacePkgs[dep]) {
          val.error(`"${dep}" referenced by ${file} does not exist as a workspace package.`);
        }
      }
    }
  }
}

if (require.main === module) {
  runStandalone(META, run);
}
module.exports = { meta: META, run, mongoViolations };
