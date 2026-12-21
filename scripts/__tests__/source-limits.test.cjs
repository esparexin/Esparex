const { test } = require('node:test');
const assert = require('node:assert/strict');
const { allowedLines, classify, physicalLines, maintained, excluded } = require('../policy/source-limits.cjs');
const { readBaseline, verifyCaps, verifyStagedPolicy } = require('../guard-pr-quality.js');
const baseline = require('../policy/oversized-baseline.json');

test('all maintained categories have a limit, including pages and unknown owners', () => {
  for (const [file, limit] of Object.entries({
    'app/page.tsx': 100, 'app/layout.jsx': 100, 'ui/Button.tsx': 150, 'useWallet.ts': 150,
    'backend/api/src/controllers/invoice.ts': 200, 'app/route.ts': 200,
    'app/page.js': 100, 'hooks/layout.ts': 100, 'hooks/state.ts': 150,
    'backend/api/src/handlers/Widget.tsx': 150, 'backend/api/src/handlers/helpers/id.ts': 150,
    'app/route.js': 200, 'apps/web/src/components/Button.js': 150, 'other.mts': 250,
    'tests/user.spec.tsx': 250, 'other.css': 250, 'tools/unknown.cjs': 250,
  })) {
    assert.ok(maintained(file));
    assert.equal(classify(file)[1], limit);
    assert.equal(allowedLines(file, 0), limit);
  }
  assert.ok(!excluded('src/generated/manual.ts'));
  assert.ok(excluded('types.d.ts'));
  assert.ok(!maintained('dist/index.js'));
  assert.equal(physicalLines('hello\n\n'), 2);
  assert.equal(physicalLines('hello'), 1);
  assert.equal(physicalLines('one\r\ntwo\rthree\n'), 3);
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

test('staged census accepts only a main-approved tightening and prevents rollback', () => {
  const prior = structuredClone(baseline);
  prior.caps.Service++;
  prior.counts.Service++;
  const old = JSON.stringify(prior);
  const next = JSON.stringify(baseline);
  const check = (candidate, head = old, main = next) =>
    verifyStagedPolicy(candidate, old, head, ref => {
      assert.equal(ref, 'refs/remotes/origin/main');
      return main;
    });

  assert.doesNotThrow(() => check(old));
  assert.doesNotThrow(() => check(next));
  assert.doesNotThrow(() => check(next, next));
  assert.throws(() => check(old, next), /policy review/);
  assert.throws(() => check(next, old, old), /policy review/);
  assert.throws(() => check(next, old, ''), /policy review/);
  assert.throws(() => check(next + ' '), /policy review/);
  assert.throws(() => check('{}'));
  for (const field of ['caps', 'counts']) {
    const relaxed = structuredClone(baseline);
    relaxed[field].Controller++;
    const text = JSON.stringify(relaxed);
    assert.throws(() => check(text, old, text), /ceiling/);
  }
  const stricter = structuredClone(baseline);
  stricter.caps.Service--;
  assert.throws(() => check(next, JSON.stringify(stricter)), /ceiling/);
  const unexpected = JSON.stringify({ ...baseline, waiver: true });
  assert.throws(() => check(unexpected, old, unexpected), /policy review/);
  const metadata = JSON.stringify({ ...prior, updatedAt: 'changed' });
  assert.throws(() => check(metadata, old, metadata), /policy review/);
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

test('main-only checkout checks the entire PR and the full push after main advances', t => {
  const fs = require('node:fs');
  const path = require('node:path');
  const { execFileSync } = require('node:child_process');
  const cwd = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'main-scope-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const env = { ...process.env, CI: 'true', GITHUB_BASE_REF: '', GITHUB_EVENT_NAME: '' };
  const run = (bin, args, vars = {}) =>
    execFileSync(bin, args, { cwd, encoding: 'utf8', env: { ...env, ...vars } }).trim();
  const git = (...args) => run('git', args);
  const scope = require.resolve('../git/esparex/diff-scope');
  const files = vars => run(process.execPath, ['-e',
    'console.log(require(process.argv[1]).getChangedFiles(process.cwd()).files.join(","))', scope], vars);
  git('init', '-q', '-b', 'main');
  const commit = file => {
    fs.writeFileSync(path.join(cwd, file), file);
    git('add', file);
    git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', 'commit', '-qm', file);
  };
  commit('base');
  const before = git('rev-parse', 'HEAD');
  git('update-ref', 'refs/remotes/origin/main', before);
  commit('first');
  commit('second');
  assert.equal(files({ GITHUB_BASE_REF: 'main' }), 'first,second');
  assert.equal(files({}), 'first,second');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  const event = path.join(cwd, 'push.json');
  fs.writeFileSync(event, JSON.stringify({ before }));
  assert.equal(files({ GITHUB_EVENT_NAME: 'push', GITHUB_REF: 'refs/heads/main',
    GITHUB_EVENT_PATH: event }), 'first,second');

  const { pushPlan } = require(scope);
  const ref = 'refs/heads/topic';
  const previous = git('rev-parse', 'HEAD');
  commit('README.md');
  const head = git('rev-parse', 'HEAD');
  const update = (old, tip = head) => [ref, tip, ref, old].join(' ');
  assert.deepEqual(pushPlan(cwd, update(previous)), [['run', 'repo:gate']]);
  assert.equal(pushPlan(cwd, update(before)).length, 3);
  assert.deepEqual(pushPlan(cwd, update('0'.repeat(40))), [['run', 'repo:gate']]);
  assert.throws(() => pushPlan(cwd, update(head, previous)), /HEAD/);
  assert.throws(() => pushPlan(cwd, update('a'.repeat(40))), /sync/i);
  assert.throws(() => pushPlan(cwd, 'bad input'));
  assert.deepEqual(pushPlan(cwd, ''), []);
  const ui = 'apps/web/src/components/Title.tsx';
  fs.mkdirSync(path.dirname(path.join(cwd, ui)), { recursive: true });
  const change = text => {
    const base = git('rev-parse', 'HEAD');
    fs.writeFileSync(path.join(cwd, ui), text);
    git('add', ui);
    git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', 'commit', '-qm', 'ui');
    return pushPlan(cwd, update(base, git('rev-parse', 'HEAD')));
  };
  const full = [['run', 'repo:gate'], ['run', 'type-check'], ['test']];
  assert.deepEqual(change('<div className="grid" />'), full);
  assert.deepEqual(change('<div className="flex" />').at(-1), ['test', '-w', '@esparex/apps-web']);
  assert.deepEqual(change('<div className="flex" onClick={save} />'), full);
  assert.throws(() => pushPlan(cwd, update(head, git('rev-parse', 'HEAD')) + '\ninvalid'));
});

test('documentation policy rejects replacements, extra reports, stale rules and broken links', () => {
  const { checkDocuments } = require('../guard-doc-hygiene.js');
  const fs = require('node:fs');
  const paths = require('node:child_process').execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0');
  const read = file => fs.readFileSync(file, 'utf8');
  const violations = (files, override) => checkDocuments(files, file => override?.[file] ?? read(file));
  assert.deepEqual(violations(paths), []);
  for (const extra of [
    'docs/audit.MD', '.agents/other/SKILL.md', 'architecture.markdown', 'PLAN.mdx',
    'docs/audits/PHASE_AUDIT_REPORT.md', 'docs/architecture/adr/PDR-001-action-color.md',
  ]) {
    assert.ok(violations([...paths, extra]).some(error => error.includes(extra)));
  }
  assert.ok(violations(paths, { 'README.md': read('AGENTS.md') }).some(error => error.includes('duplicate')));
  const replaced = paths.map(file => file === 'AGENTS.md' ? 'docs/rules.md' : file);
  assert.ok(violations(replaced).some(error => error.includes('AGENTS.md')));
  for (const content of [' ', 'line\n'.repeat(151), 'Mandatory empty opening commit',
    'Mandatory responsibility audit scoring', 'single authoritative engineering governance document', '[old](gone.md)']) {
    assert.ok(violations(paths, { 'AGENTS.md': content }).length, content);
  }
});

test('push scope narrows only recognized low-risk changes and never duplicates workspace runs', () => {
  const { verificationCommands } = require('../git/esparex/diff-scope');
  const web = 'apps/web/src/__tests__/catalog.spec.ts';
  const component = 'apps/web/src/components/user/ListingTitle.tsx';
  const commands = (...files) => verificationCommands(files);
  const gate = ['run', 'repo:gate'];
  const full = [gate, ['run', 'type-check'], ['test']];
  const webType = ['run', 'type-check', '-w', '@esparex/apps-web'];
  assert.deepEqual(commands(web, 'AGENTS.md'), [
    gate, webType, ['test', '-w', '@esparex/apps-web', '--', 'src/__tests__/catalog.spec.ts'],
  ]);
  assert.deepEqual(commands(component, web), [gate, webType, ['test', '-w', '@esparex/apps-web']]);
  assert.equal(commands(web, 'core/src/__tests__/services/Catalog.spec.ts').length, 5);
  for (const file of ['packages/contracts/src/order.ts', 'core/src/services/Listing.ts', 'shared/src/index.ts',
    'apps/web/src/components/user/ad-card/Card.tsx', 'apps/admin/src/components/Permissions.tsx',
    'apps/web/src/components/user/Checkout.tsx', 'apps/mobile/src/__tests__/Payment.spec.ts',
    'backend/api/src/auth.ts', '.husky/pre-push', 'package-lock.json', 'unknown']) {
    assert.deepEqual(commands(web, file), full, file);
  }
});
