const test = require('node:test');
const assert = require('node:assert/strict');
const { parseReport, assess } = require('../git/esparex/knip-validator');
const auditor = require('../git/esparex/auditor-validator');

const baseline = Object.freeze({
  identities: ['types:module.ts:example'],
  maxUnusedFiles: 0, maxUnusedExports: 2, maxUnusedTypes: 2, maxDuplicateExports: 2,
});
const row = { file: 'module.ts', dependencies: [], files: [], exports: [], types: [], duplicates: [] };
const symbol = { name: 'example' };
const parse = (...issues) => parseReport(JSON.stringify({ issues }));

test('counts distinct v6 unused paths separately from symbol and dependency findings', () => {
  const unused = { ...row, file: 'unused.ts', files: [{ name: 'unused.ts' }] };
  const report = parse(unused, unused, { ...row, exports: [symbol], dependencies: [symbol] });
  assert.deepEqual(report.counts, { files: 1, exports: 1, types: 0, duplicates: 0 });
  assert.deepEqual(report.dependencies, ['module.ts: example']);
  const result = assess(report, baseline);
  assert.match(result.errors[0], /1 exceeds 0.*unused\.ts/);
  assert.equal(result.next, null);
});

test('rejects malformed, partial and incompatible reports', () => {
  for (const raw of ['{', '{}', '{"files":["unused.ts"],"issues":[]}']) {
    assert.throws(() => parseReport(raw));
  }
  for (const key of Object.keys(row)) assert.throws(() => parse({ ...row, [key]: undefined }));
});

test('blocks every symbol regression and rejects incomplete limits', () => {
  for (const key of ['exports', 'types', 'duplicates']) {
    const result = assess(parse({ ...row, [key]: [symbol, symbol, symbol] }), baseline);
    assert.match(result.errors[0], /3 exceeds 2/);
    assert.equal(result.next, null);
  }
  assert.throws(() => assess(parse(), { ...baseline, maxUnusedFiles: undefined }));
});

test('only tightens on clean scans and keeps the zero file limit', () => {
  const report = parse({ ...row, types: [symbol] });
  const { next } = assess(report, baseline);
  assert.deepEqual(next, { ...baseline, maxUnusedTypes: 1, maxUnusedExports: 0, maxDuplicateExports: 0 });
  assert.equal(assess(report, next).next, null);
});

test('a failed scan cannot reuse a saved passing audit', () => {
  const errors = [];
  auditor.run({ error: message => errors.push(message) }, { knip: null });
  assert.match(errors[0], /failed Knip scan/);
});

test('Metro config discovery leaves a clean workspace and Knip stdout untouched', t => {
  const fs = require('node:fs');
  const path = require('node:path');
  const { execFileSync } = require('node:child_process');
  const root = path.resolve(__dirname, '../..');
  const cwd = fs.mkdtempSync(path.join(root, '.knip-metro-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  for (const file of ['package.json', 'tsconfig.json']) {
    fs.copyFileSync(path.join(root, file), path.join(cwd, file));
  }
  const stdout = execFileSync(process.execPath, [path.join(root, 'apps/mobile/metro.config.js')], {
    cwd, encoding: 'utf8', env: { ...process.env, CI: 'true' },
  });
  assert.equal(stdout.trim(), '');
  assert.equal(fs.existsSync(path.join(cwd, 'nativewind-env.d.ts')), false);
  assert.equal(fs.readFileSync(path.join(cwd, 'tsconfig.json'), 'utf8'),
    fs.readFileSync(path.join(root, 'tsconfig.json'), 'utf8'));
});

test('same-count replacements, new dependencies and restored findings are blocked', () => {
  const original = parse({ ...row, types: [symbol] });
  const fixed = assess(original, baseline).next;
  for (const issue of [{ file: 'other.ts', types: [symbol] }, { types: [{ name: 'other' }] },
    { dependencies: [symbol] }]) {
    assert.ok(assess(parse({ ...row, ...issue }), fixed).errors.length);
  }
  const zero = assess(parse(), fixed).next;
  assert.deepEqual(zero.identities, []);
  assert.ok(assess(original, zero).errors.length);
});

test('duplicate guard rejects empty scans, rounded-down clones and clone replacements', () => {
  const { cloneIdentities } = require('../git/esparex/duplicate-validator');
  const report = { statistics: { total: { sources: 1, clones: 0, percentage: 0 } }, duplicates: [] };
  assert.throws(() => cloneIdentities({}));
  assert.deepEqual(cloneIdentities(report), []);
  const clone = { firstFile: { name: 'a.ts' }, secondFile: { name: 'b.ts' }, fragment: 'original' };
  report.duplicates.push(clone);
  assert.throws(() => cloneIdentities(report));
  report.statistics.total.clones++;
  const previous = cloneIdentities(report);
  assert.equal(previous.length, 1);
  clone.fragment = 'replacement';
  assert.notDeepEqual(cloneIdentities(report), previous);
});

test('policy edits cannot restore a resolved identity, raise zero or duplicate an exception', () => {
  const { verifyZero } = require('../git/esparex/diff-scope');
  const { limits: knipLimits } = require('../git/esparex/knip-validator');
  const zero = require('../policy/knip-baseline.json');
  const fields = Object.values(knipLimits);
  verifyZero(zero, fields);
  for (const field of fields) {
    for (const value of [undefined, 1, -1, '0']) {
      assert.throws(() => verifyZero({ ...zero, [field]: value }, fields));
    }
  }
  assert.throws(() => verifyZero({ ...zero, identities: baseline.identities }, fields));
  assert.throws(() => verifyZero({ ...zero, identities: baseline.identities.concat(baseline.identities) }, fields));
});

test('only a real cross-module declaration reference resolves a model type finding', () => {
  const { recordModelReferences } = require('../git/esparex/knip-validator');
  const refs = new Set();
  recordModelReferences(refs, 'services/Reader.d.ts', [
    'export declare function read(): Promise<import("../models/Item").Item>;',
    '// import("../models/Item").Dead',
    'export type Other = import("../elsewhere/Item").Other;',
  ].join('\n'));
  assert.deepEqual([...refs], ['types:core/src/models/Item.ts:Item']);
  const finding = { ...row, file: 'core/src/models/Item.ts', types: [{ name: 'Item' }, { name: 'Dead' }] };
  const result = parseReport(JSON.stringify({ issues: [finding] }), refs);
  assert.equal(result.counts.types, 1);
  assert.deepEqual(result.identities, ['types:core/src/models/Item.ts:Dead']);
});
