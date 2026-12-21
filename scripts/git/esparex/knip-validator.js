#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { runStandalone, ROOT } = require('../shared');

const { newFindings } = require('./diff-scope');
const META = { id: 'KNIP-001', name: 'Knip Unused & Duplicate Export Baseline', version: '2.0.0', category: 'Architecture' };
const BASELINE_PATH = path.join(ROOT, 'scripts/policy/knip-baseline.json');
const limits = {
  files: 'maxUnusedFiles',
  exports: 'maxUnusedExports',
  types: 'maxUnusedTypes',
  duplicates: 'maxDuplicateExports',
};

// Knip sees source imports, but inferred service returns also expose model interfaces.
function recordModelReferences(refs, file, text) {
  const ts = require('typescript');
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest);
  function visit(node) {
    if (ts.isImportTypeNode(node) && node.qualifier && ts.isIdentifier(node.qualifier) &&
        ts.isLiteralTypeNode(node.argument) && ts.isStringLiteral(node.argument.literal)) {
      const target = path.posix.join(path.posix.dirname(file), node.argument.literal.text);
      if (target.startsWith('models/') && file !== target + '.d.ts') {
        refs.add('types:core/src/' + target + '.ts:' + node.qualifier.text);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}

function coreModelReferences() {
  const ts = require('typescript');
  const dir = path.join(ROOT, 'core');
  const config = ts.readConfigFile(path.join(dir, 'tsconfig.json'), ts.sys.readFile);
  if (config.error) throw new Error('Cannot read Core compiler settings');
  const { fileNames, options, errors } = ts.parseJsonConfigFileContent(config.config, ts.sys, dir);
  if (errors.length || !options.outDir) throw new Error('Invalid Core compiler settings');
  const refs = new Set();
  // Emit in memory from current sources. Never trust a previous build's dist directory.
  const program = ts.createProgram(fileNames, { ...options, noCheck: true, emitDeclarationOnly: true });
  const pending = new Set(fileNames.filter(file => file.endsWith('.ts') && !file.endsWith('.d.ts')));
  const result = program.emit(undefined, (file, text, _bom, _error, sources) => {
    for (const source of sources ?? []) pending.delete(source.fileName);
    if (file.endsWith('.d.ts') && text.includes('models/')) {
      recordModelReferences(refs, path.relative(options.outDir, file).split(path.sep).join('/'), text);
    }
  });
  if (pending.size || result.diagnostics.length) {
    const errors = result.diagnostics.map(d => ts.flattenDiagnosticMessageText(d.messageText, ' '));
    throw new Error('Core declaration emit failed: ' + [...pending, ...errors].slice(0, 3).join(', '));
  }
  return refs;
}

function parseReport(raw, references = new Set()) {
  const report = JSON.parse(raw);
  if (!Array.isArray(report?.issues) || 'files' in report) throw new Error('Unexpected Knip JSON report');
  const files = new Set();
  const identities = [];
  const dependencies = [];
  const counts = { files: 0, exports: 0, types: 0, duplicates: 0 };
  for (const row of report.issues) {
    if (typeof row?.file !== 'string' || !row.file.trim()) throw new Error('Missing Knip issue path');
    for (const key of Object.keys(limits)) {
      if (!Array.isArray(row[key])) throw new Error(`Missing Knip ${key} array in ${row.file}`);
      if (key === 'files') continue;

      for (const finding of row[key]) {
        const names = [finding].flat().map(item => item?.name).sort();
        if (!names.length || names.some(name => typeof name !== 'string' || !name)) throw new Error('Invalid Knip symbol');
        const identity = [key, row.file, names.join(',')].join(':');
        if (key === 'types' && references.has(identity)) continue;
        counts[key]++;
        identities.push(identity);
      }
    }
    if (row.files.length) files.add(row.file);
    if (!Array.isArray(row.dependencies)) throw new Error('Missing Knip dependencies');
    for (const dependency of row.dependencies) {
      if (!dependency?.name) throw new Error('Missing Knip dependency name');
      dependencies.push(`${row.file}: ${dependency.name}`);
    }
  }
  counts.files = files.size;
  for (const dependency of dependencies) identities.push('dependencies:' + dependency);
  return { counts, files: [...files].sort(), dependencies, identities: identities.sort() };
}

function assess(report, baseline) {
  const errors = [];
  const next = { ...baseline };
  for (const [key, limit] of Object.entries(limits)) {
    const maximum = baseline[limit];
    if (!Number.isSafeInteger(maximum) || maximum < 0) throw new Error(`Invalid Knip baseline: ${limit}`);
    const actual = report.counts[key];
    if (actual > maximum) {
      const details = key === 'files' ? ` — ${report.files.join(', ')}` : '';
      errors.push(`Knip ${key}: ${actual} exceeds ${maximum}${details}`);
    }
    next[limit] = Math.min(actual, maximum);
  }
  for (const id of newFindings(report.identities, baseline.identities)) errors.push('New Knip finding: ' + id);
  next.identities = report.identities;
  const improved = next.identities.length < baseline.identities.length ||
    Object.values(limits).some(key => next[key] < baseline[key]);
  return { ...report, errors, next: improved && !errors.length ? next : null };
}

function scan() {
  const packageDir = path.join(ROOT, 'node_modules/knip');
  const cli = path.join(packageDir, require(path.join(packageDir, 'package.json')).bin.knip);
  // Use the installed CLI even on builds without npm bin links. Never accept partial stdout on failure.
  const raw = execFileSync(process.execPath, [cli, '--reporter', 'json', '--no-exit-code'], {
    cwd: ROOT, encoding: 'utf8', maxBuffer: 50 * 1024 * 1024, env: { ...process.env, CI: 'true' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return assess(parseReport(raw, coreModelReferences()), JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8')));
}

function run(val, context = {}) {
  try {
    context.knip = null;
    const result = scan();
    context.knip = result;
    for (const error of result.errors) val.error(error);
    if (result.dependencies.length) val.info(`Knip dependencies for review: ${result.dependencies.join(', ')}`);
    val.info(`Knip findings: ${JSON.stringify(result.counts)}`);
    if (result.next) {
      fs.writeFileSync(BASELINE_PATH, JSON.stringify({ ...result.next, updatedAt: new Date().toISOString() }, null, 2) + '\n');
      val.error('Knip baseline tightened. Review and commit the updated baseline before pushing.');
    }
  } catch (error) {
    val.error(`Knip validation failed: ${error.message}`);
  }
}

if (require.main === module) {
  runStandalone(META, run);
}
module.exports = { meta: META, run, scan, parseReport, assess, recordModelReferences };
