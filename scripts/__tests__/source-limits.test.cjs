const { test } = require('node:test');
const assert = require('node:assert/strict');
const { allowedLines, classify, physicalLines, maintained, excluded } = require('../policy/source-limits.cjs');
const { readBaseline, verifyCaps, verifyStagedPolicy } = require('../guard-pr-quality.js');
const baseline = require('../policy/oversized-baseline.json');

test('all maintained categories have a limit, including pages and unknown owners', () => {
  for (const [file, limit] of Object.entries({
    'app/page.tsx': 100, 'app/layout.jsx': 100, 'ui/Button.tsx': 150, 'useWallet.ts': 150,
    'backend/api/src/controllers/invoice.ts': 200, 'app/route.ts': 200,
    'tests/user.spec.tsx': 250, 'other.css': 250, 'tools/unknown.cjs': 250,
  })) {
    assert.ok(maintained(file));
    assert.equal(classify(file)[1], limit);
    assert.equal(allowedLines(file, 0), limit);
  }
  assert.ok(excluded('types.d.ts'));
  assert.ok(!maintained('dist/index.js'));
  assert.equal(physicalLines('hello\n\n'), 2);
  assert.equal(physicalLines('hello'), 1);
});

test('no extra lines on existing debt or increased debt on rename', () => {
  assert.equal(allowedLines('a.ts', 300), 300);
  assert.equal(allowedLines('a.ts', 299), 299);
  assert.equal(allowedLines('b.ts', 300, 'a.ts'), 300);
  assert.equal(allowedLines('page.tsx', 300, 'a.ts'), 150);
  assert.equal(allowedLines('page.tsx', 300, 'generated/a.ts'), 100);
});

test('missing, incomplete and corrupt baselines fail closed', () => {
  for (const text of [undefined, '{', '{}', JSON.stringify({ ...baseline, caps: {} })]) {
    assert.throws(() => readBaseline(text));
  }
});


test('a PR cannot raise historical ceilings or reported debt', () => {
  const empty = Object.fromEntries(Object.keys(baseline.caps).map(key => [key, 0]));
  assert.doesNotThrow(() => verifyCaps(baseline, baseline, empty));
  for (const field of ['caps', 'counts']) {
    const changed = structuredClone(baseline);
    changed[field].Hook += 1;
    assert.throws(() => verifyCaps(changed, baseline, empty), /ceiling/);
  }
  assert.throws(() => verifyCaps(baseline, baseline, { ...empty, Hook: baseline.caps.Hook + 1 }), /ceiling/);
});

test('staged census accepts only a shared upstream tightening and prevents rollback', () => {
  const prior = structuredClone(baseline);
  prior.caps.Service++;
  prior.counts.Service++;
  const old = JSON.stringify(prior);
  const next = JSON.stringify(baseline);
  const check = (candidate, head = old, main = next, develop = next) =>
    verifyStagedPolicy(candidate, old, head, ref => ({ 'refs/remotes/origin/main': main, 'refs/remotes/origin/develop': develop })[ref]);

  assert.doesNotThrow(() => check(old));
  assert.doesNotThrow(() => check(next));
  assert.doesNotThrow(() => check(next, next));
  assert.throws(() => check(old, next), /policy review/);
  assert.throws(() => check(next, old, old), /policy review/);
  assert.throws(() => check(next, old, next, old), /policy review/);
  assert.throws(() => check(next, old, next, ''), /policy review/);
  assert.throws(() => check(next + ' '), /policy review/);
  assert.throws(() => check('{}'));
  for (const field of ['caps', 'counts']) {
    const relaxed = structuredClone(baseline);
    relaxed[field].Controller++;
    const text = JSON.stringify(relaxed);
    assert.throws(() => check(text, old, text, text), /ceiling/);
  }
  const stricter = structuredClone(baseline);
  stricter.caps.Service--;
  assert.throws(() => check(next, JSON.stringify(stricter)), /ceiling/);
  const unexpected = JSON.stringify({ ...baseline, waiver: true });
  assert.throws(() => check(unexpected, old, unexpected, unexpected), /policy review/);
  const metadata = JSON.stringify({ ...prior, updatedAt: 'changed' });
  assert.throws(() => check(metadata, old, metadata, metadata), /policy review/);
});

test('an unresolved integration base blocks the check', () => {
  const { spawnSync } = require('node:child_process');
  const result = spawnSync(process.execPath, [require.resolve('../guard-pr-quality.js')], {
    encoding: 'utf8', env: { ...process.env, GITHUB_BASE_REF: 'missing ref for governance fixture' },
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /merge-base/);
});

test('design-token tree enforces zero without creating or rewriting a baseline', t => {
  const fs = require('node:fs');
  const path = require('node:path');
  const { spawnSync } = require('node:child_process');
  const root = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'token-policy-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const dir of ['scripts/policy', 'apps/web/src', 'packages/ui/src']) {
    fs.mkdirSync(path.join(root, dir), { recursive: true });
  }
  for (const file of ['design-token-tree.js', 'design-token-rules.js', 'enforce-design-token-adoption.js']) {
    fs.copyFileSync(path.join(__dirname, '..', file), path.join(root, 'scripts', file));
  }
  const policy = path.join(root, 'scripts/policy/design-token-baseline.json');
  const source = path.join(root, 'apps/web/src/Button.tsx');
  const run = () => spawnSync(process.execPath, ['scripts/enforce-design-token-adoption.js', '--tree'],
    { cwd: root, encoding: 'utf8' });
  fs.writeFileSync(source, '<button className="bg-primary" />');
  assert.equal(run().status, 1);
  assert.equal(fs.existsSync(policy), false);
  for (const invalid of ['{', '{}', '{"totalViolations":1}', '{"totalViolations":"0"}']) {
    fs.writeFileSync(policy, invalid);
    assert.equal(run().status, 1);
    assert.equal(fs.readFileSync(policy, 'utf8'), invalid);
  }
  const zero = '{"totalViolations":0}';
  fs.writeFileSync(policy, zero);
  assert.equal(run().status, 0);
  fs.writeFileSync(source, '<button className="bg-blue-600" />');
  const regression = run();
  assert.match(regression.stderr, /Button.tsx:1/);
  assert.equal(regression.status, 1);
  fs.writeFileSync(source, '// design-token-ignore\n<button className="text-sm" />');
  assert.equal(run().status, 1);
  assert.equal(fs.readFileSync(policy, 'utf8'), zero);
});
