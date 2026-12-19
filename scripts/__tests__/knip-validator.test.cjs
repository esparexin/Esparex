const test = require('node:test');
const assert = require('node:assert/strict');
const { parseReport, assess } = require('../git/esparex/knip-validator');
const auditor = require('../git/esparex/auditor-validator');

const baseline = Object.freeze({
  maxUnusedFiles: 0, maxUnusedExports: 2, maxUnusedTypes: 2, maxDuplicateExports: 2,
});
const row = { file: 'module.ts', files: [], exports: [], types: [], duplicates: [] };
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
    assert.equal(result.errors.length, 1);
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
