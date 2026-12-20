#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { runStandalone, ROOT } = require('../shared');

const META = { id: 'KNIP-001', name: 'Knip Unused & Duplicate Export Baseline', version: '2.0.0', category: 'Architecture' };
const BASELINE_PATH = path.join(ROOT, 'scripts/policy/knip-baseline.json');
const limits = {
  files: 'maxUnusedFiles',
  exports: 'maxUnusedExports',
  types: 'maxUnusedTypes',
  duplicates: 'maxDuplicateExports',
};

function parseReport(raw) {
  const report = JSON.parse(raw);
  if (!Array.isArray(report?.issues) || 'files' in report) throw new Error('Unexpected Knip JSON report');
  const files = new Set();
  const dependencies = [];
  const counts = { files: 0, exports: 0, types: 0, duplicates: 0 };
  for (const row of report.issues) {
    if (typeof row?.file !== 'string' || !row.file.trim()) throw new Error('Missing Knip issue path');
    for (const key of Object.keys(limits)) {
      if (!Array.isArray(row[key])) throw new Error(`Missing Knip ${key} array in ${row.file}`);
      if (key !== 'files') counts[key] += row[key].length;
    }
    if (row.files.length) files.add(row.file);
    for (const dependency of row.dependencies ?? []) dependencies.push(`${row.file}: ${dependency.name}`);
  }
  counts.files = files.size;
  return { counts, files: [...files].sort(), dependencies };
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
  const improved = Object.values(limits).some(key => next[key] < baseline[key]);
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
  return assess(parseReport(raw), JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8')));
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
      val.info('Knip baseline tightened');
    }
  } catch (error) {
    val.error(`Knip validation failed: ${error.message}`);
  }
}

if (require.main === module) {
  runStandalone(META, run);
}
module.exports = { meta: META, run, scan, parseReport, assess };
