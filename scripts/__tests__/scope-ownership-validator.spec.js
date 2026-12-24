const {
  matchHighRisk,
  scanAddedLines,
  scanNewFilePath,
  parseDeclaredScope,
  evaluateScope,
  detectOscillation,
  hasScopeEvidence,
  hasScopeOverride,
} = require('../git/esparex/scope-ownership-validator');

const { highRiskPaths } = require('../../.agents/governance/CANONICAL_OWNERSHIP_REGISTRY.json');

const GOOD_EVIDENCE = [
  'SCOPE-CONTRACT: narrow login popup fix.',
  'High-Risk Touched: apps/web/src/components/auth/AuthModal.tsx',
  'Ownership Evidence: Sheet owns scroll; AuthModalContext owns sheet.',
  'Blast Radius: mobile, keyboard, scroll.',
  'Regression Rows: open/close PASS, home_scrolling PASS.',
  'Declared Files:',
  '- apps/web/src/components/auth/AuthModal.tsx',
].join('\n');

function runTests() {
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✓ ${message}`);
      passed++;
    } else {
      console.error(`  ✗ ${message}`);
      failed++;
    }
  }

  // A — Narrow local change: PASS (no high-risk, no second owner).
  assert(
    evaluateScope({ changedFiles: ['apps/web/src/components/user/ProfileCard.tsx'], newFiles: [], highRiskTouched: [], evidenceText: 'Declared Files: apps/web/src/components/user/ProfileCard.tsx' }).errors.length === 0,
    'A: narrow local change passes with no high-risk files touched'
  );
  assert(scanAddedLines('apps/web/src/components/user/ProfileCard.tsx', ['const x = 1;']).length === 0,
    'A: clean added lines produce no second-owner violations');

  for (const file of ['new.ts', 'modified.js', 'deleted.spec.ts', 'old name.md', 'new name.md']) {
    const input = { changedFiles: [file], newFiles: [], highRiskTouched: [], evidenceText: 'Declared Files: other' };
    assert(evaluateScope(input).errors.length === 1, 'undeclared path rejected ' + file);
    assert(!evaluateScope({ ...input, evidenceText: 'Declared Files: ' + file }).errors.length, 'declared ' + file);
  }

  // B — Narrow request modifies unrelated shared owner: FAIL.
  assert(scanAddedLines('apps/web/src/components/auth/AuthModal.tsx', ['fixed inset-0 top-0 bottom-0']).length === 1,
    'B: fullscreen override in AuthModal fails (shared keyboard contract)');
  assert(scanAddedLines('apps/web/src/hooks/useVisualViewport.ts', ['document.body.style.position = "fixed";']).length === 1,
    'B: second scroll-lock writer fails (Radix owns scroll lock)');
  assert(scanAddedLines('apps/web/src/components/user/ProfileCard.tsx', ['pb-[var(--keyboard-height,0px)]']).length === 1,
    'B: second keyboard-height compensator fails (Sheet + viewport hook own it)');
  assert(
    evaluateScope({
      changedFiles: ['packages/ui/src/feedback/Sheet.tsx'],
      newFiles: [],
      highRiskTouched: ['packages/ui/src/feedback/Sheet.tsx'],
      evidenceText: 'fix popup',
    }).errors.length === 1,
    'B: high-risk shared file without evidence fails'
  );

  // C — Shared owner changed with valid evidence: PASS.
  assert(
    evaluateScope({
      changedFiles: ['apps/web/src/components/auth/AuthModal.tsx'],
      newFiles: [],
      highRiskTouched: ['apps/web/src/components/auth/AuthModal.tsx'],
      evidenceText: GOOD_EVIDENCE,
    }).errors.length === 0,
    'C: high-risk change with scope-contract evidence passes'
  );
  assert(
    evaluateScope({
      changedFiles: ['packages/ui/src/feedback/Sheet.tsx'],
      newFiles: [],
      highRiskTouched: ['packages/ui/src/feedback/Sheet.tsx'],
      evidenceText: 'SCOPE-OVERRIDE: shared primitive fix. why_this_owner: Radix wrapper owns it. consumers_checked: 4 sheets. blast_radius: modal only. regression_coverage: sheet specs PASS.',
    }).errors.length === 1,
    'C: an override claim alone cannot bypass scope review'
  );
  for (const evidenceText of [GOOD_EVIDENCE.split('Declared Files:')[0], GOOD_EVIDENCE.replaceAll('apps/web/src/components/auth/', '')]) {
    assert(evaluateScope({ newFiles: [], highRiskTouched: ['apps/web/src/components/auth/AuthModal.tsx'], evidenceText })
      .errors.length === 1, 'C: require exact declared paths');
  }
  assert(scanAddedLines('apps/web/src/__tests__/x.spec.ts', ['it.' + 'skip("fails", callback)']).length === 1,
    'C: test exclusion fails'
  );

  // D — New competing owner: FAIL when mechanically provable.
  assert(scanNewFilePath('packages/ui/src/feedback/sheetScrollLock.ts') !== null, 'D: resurrected sheetScrollLock module fails');
  assert(scanAddedLines('apps/web/src/components/user/ReportAdDialog.tsx', ['openSheet("auth")']).length === 1,
    'D: second auth-sheet owner fails (AuthModalContext owns it)');
  assert(scanAddedLines('apps/web/src/lib/authHelpers.ts', ["if (url.includes('auth/send-otp')) retry();"]).length === 1,
    'D: second OTP/retry matcher fails (lib/api/RequestPolicy owns it)');
  assert(scanAddedLines('apps/web/src/lib/api/RequestPolicy.ts', ["if (url.includes('auth/send-otp')) retry();"]).length === 0,
    'D: canonical retry owner itself does not fail');

  assert(scanAddedLines('apps/web/src/lib/api/client.ts', ['function isSendOtpRequest(url) {']).length === 1,
    'Client re-export cannot become a second request matcher');

  // E — Declared scope differs from actual diff: FAIL.
  assert(
    evaluateScope({
      changedFiles: ['apps/web/src/components/auth/AuthModal.tsx', 'packages/ui/src/feedback/Sheet.tsx'],
      newFiles: [],
      highRiskTouched: ['apps/web/src/components/auth/AuthModal.tsx', 'packages/ui/src/feedback/Sheet.tsx'],
      evidenceText: `${GOOD_EVIDENCE}`,
    }).errors.length === 1,
    'E: undeclared shared file in actual diff fails scope check'
  );

  // F — Required regression row missing: FAIL without regression evidence.
  assert(!hasScopeEvidence('SCOPE-CONTRACT + High-Risk + Blast without the final gate word.'), 'F: evidence missing regression rows fails');
  assert(hasScopeEvidence(GOOD_EVIDENCE), 'F: evidence with regression rows passes');
  assert(
    Object.keys(detectOscillation({})).length === 0 &&
      detectOscillation({ 'packages/ui/src/feedback/Sheet.tsx': 3 }).length === 1,
    'F/oscillation: repeat-touch on same high-risk owner warns'
  );

  for (const file of ['apps/web/src/styles/globals.css', 'apps/admin/src/styles/globals.css',
    'apps/admin/tailwind.config.ts', 'packages/mobile-ui/src/tokens/motion.ts']) {
    assert(matchHighRisk(file, highRiskPaths), 'Shared styling owner covered: ' + file);
  }
  const write = 'root.style.setProperty("--visual-viewport-height", height)';
  assert(!scanAddedLines('packages/ui/src/hooks/useVisualViewport.ts', [write]).length, 'Shared viewport writer passes');
  assert(scanAddedLines('apps/web/src/hooks/useVisualViewport.ts', [write]).length === 1, 'App cannot replace viewport writer');
  assert(scanAddedLines('apps/admin/src/view.ts', ['document.body.style.position = "fixed"']).length === 1, 'Admin scroll lock fails');
  const auth = 'apps/web/src/components/auth/AuthModal.tsx';
  assert(evaluateScope({ changedFiles: [auth, 'apps/admin/src/view.css'], highRiskTouched: [auth],
    newFiles: [], evidenceText: GOOD_EVIDENCE }).errors.length === 1, 'Undeclared local CSS in shared change fails');
  const rows = 'open/close PASS, home_scrolling PASS.';
  for (const invalid of ['PASS', 'open', 'open SKIP()', 'open SKIP(TBD)', 'open PASS, retry', 'open PASS, retry FAIL']) {
    assert(!hasScopeEvidence(GOOD_EVIDENCE.replace(rows, invalid)), 'Reject incomplete regression result ' + invalid);
  }
  assert(hasScopeEvidence(GOOD_EVIDENCE.replace(rows, 'focus PASS, device SKIP(no hardware)')), 'Explicit device gap is visible');
  assert(!hasScopeEvidence(GOOD_EVIDENCE.replace(/Ownership Evidence:.*/, 'Ownership Evidence: TBD')), 'Placeholder owner fails');

  const { ownershipViolations } = require('../enforce-css-hygiene');
  const component = 'apps/web/src/styles/card.module.css';
  for (const css of ['.card { color: var(--primary); --local-width: 1rem }', '/* --primary: red */ .card button { opacity: 1 }']) {
    assert(!ownershipViolations(component, css).length, 'Scoped token consumption passes');
  }
  for (const css of ['@keyframes spin { to { transform: rotate(1turn) } }', '@import "@esparex/design-tokens/dist/web.css";',
    '.card { background: #123456 }', '.dark { --primary: red }', '@media (width > 1px) { .x { --duration-keyboard\n: 1s } }',
    '@property --text-body { inherits: false }', '.card, body { overflow: hidden }', ':root { --local: 1 }']) {
    assert(ownershipViolations(component, css).length > 0, 'Reject CSS ownership violation ' + css);
  }
  for (const code of ['style.setProperty("--primary", value)', '{"--font-primary": font}', '"[--radius:1rem]"']) {
    assert(ownershipViolations('packages/ui/src/Card.tsx', code).length === 1, 'Block literal token writes in UI');
  }
  assert(ownershipViolations('apps/admin/src/styles/globals.css', '@import "@esparex/design-tokens/dist/web.css";')
    .some(item => item.rule === 'MISSING_THEME'), 'Wrong app theme fails');

  const load = require('tsx/cjs/api').require;
  const { generateCss } = load('../../packages/design-tokens/scripts/generate-css.ts', __filename);
  const web = generateCss('web');
  const admin = generateCss('admin');
  assert(web.includes('--primary: var(--primary-hover)') && !admin.includes('--primary: var(--primary-hover)') &&
    admin.includes('--destructive: 0 62.8% 30.6%') && !web.includes('--destructive: 0 62.8% 30.6%'),
  'Preserve Web and Admin dark theme distinctions');
  assert(!generateCss().includes('--chat-') && !admin.includes('--chat-') && web.includes('--chat-action:'),
    'Web chat colors stay out of shared and Admin themes');

  const ci = require('node:fs').readFileSync(require.resolve('../../.github/workflows/ci.yml'), 'utf8');
  const trigger = new RegExp(ci.match(/grep -qE '([^']*apps\/mobile[^']*)'/)[1]);
  assert(trigger.test('packages/design-tokens/src/colors.ts') && trigger.test('apps/mobile/global.css') &&
    !trigger.test('apps/web/src/styles/globals.css'), 'Native export includes shared tokens and excludes Web-only styles');

  const { comparePolicy } = require('../git/esparex/guard-wiring-validator');
  const original = ci.replace('packages/design-tokens/|', '')
    .replace('if [ -z "$CHANGES" ] || grep', 'if [ -n "$CHANGES" ] && echo "$CHANGES" | grep')
    .replace(' <<< "$CHANGES"', '');
  comparePolicy('ci.yml', original, ci);
  const { checkScope } = require('../guard-pr-quality');
  const { throws } = require('node:assert/strict');
  throws(() => comparePolicy('ci.yml', ci, original), /mandatory/);
  throws(() => comparePolicy('ci.yml', original, ci.replace('apps/mobile/|', '')), /mandatory/);
  const job = 'jobs: { ci: { steps: [{run: npm test}] } }';
  for (const change of ['if: false', 'continue-on-error: true', 'run: echo passed']) {
    const replacement = change.startsWith('run:') ? change : 'run: npm test, ' + change;
    throws(() => comparePolicy('ci.yml', job, job.replace('run: npm test', replacement)), /mandatory/);
  }
  throws(() => comparePolicy('package.json', '{"scripts":{"test":"jest"}}', '{"scripts":{}}'), /command/);
  throws(() => comparePolicy('baseline.json', '{"count":0}', '{"count":1}'), /allowance/);
  const boundary = "module.exports = {forbidden:[{name:'layer',severity:'error'}]}";
  throws(() => comparePolicy('.dependency-cruiser.js', boundary, boundary.replace('error', 'warn')), /boundary/);
  throws(() => comparePolicy('baseline.json', '{"a":["x"]}', '{"a":["x","x"]}'), /allowance/);
  throws(() => comparePolicy('ci.yml', job, job.replace('run:', 'env: {SKIP: true}, run:')), /mandatory/);
  const knip = require('../../knip.json');
  const broadened = structuredClone(knip);
  broadened.workspaces['apps/web'].entry.push('src/**/*.ts');
  throws(() => checkScope('knip.json', JSON.stringify(knip), JSON.stringify(broadened)), /Knip/);
  const config = 'export default [{files:["**/*.ts"],rules:{example:"error"}}]';
  for (const shrunk of [config.replace('**/*.ts', 'one.ts'), config.replace('error', 'warn')]) {
    throws(() => checkScope('eslint.config.mjs', config, shrunk), /ESLint/);
  }

  // Registry + helpers sanity.
  assert(matchHighRisk('packages/ui/src/feedback/Sheet.tsx', highRiskPaths), 'high-risk matcher covers shared primitives');
  assert(!matchHighRisk('apps/web/src/components/user/ProfileCard.tsx', highRiskPaths), 'high-risk matcher ignores local files');
  assert(parseDeclaredScope(GOOD_EVIDENCE).length === 1, 'declared scope parser extracts listed files');
  assert(hasScopeOverride('scope-override with why_this_owner and regression coverage'), 'override detector accepts full override');

  console.log(`\nScope Ownership Validator Tests: ${passed} passed, ${failed} failed.`);
  if (failed > 0) throw new Error(`Scope Ownership Validator Tests failed: ${failed}`);
}

if (typeof describe === 'function') {
  describe('scope-ownership-validator', () => {
    it('enforces narrow-scope ownership controls (A-F)', () => {
      runTests();
    });
  });
} else {
  runTests();
}

require('node:test').test('quality guards reject disguised source and lost regression coverage', () => {
  const { checkChange, violation } = require('../policy/source-limits.cjs');
  const { match, deepEqual } = require('node:assert/strict');
  const limit = (file, source, lines) => violation(file, source + '\n'.repeat(lines));
  match(limit('backend/api/src/routes/orders.ts', 'router.get("/", (req,res) => res.json({}));', 201), /201 > 200/);
  match(limit('apps/web/src/view.ts', 'export function useSaved() {}', 151), /151 > 150/);
  match(limit('apps/web/src/screen.tsx', 'export default function SavedPage() {}', 101), /101 > 100/);
  const failures = (name, old, next) => checkChange(name, old, next).join();
  match(failures('src/a.ts', '', 'work();'.repeat(300)), /Packed/);
  match(failures('src/a.part2.ts', '', 'export const part = 1;'), /split/);
  match(failures('dist/manual.ts', '', 'export const code = 1;'), /generated/);
  match(failures('src/a.ts', '', '// ' + 'eslint-disable-next-line'), /suppression/);
  match(failures('src/a.ts', '', '/* ' + 'v8 ignore next */'), /suppression/);
  const before = "it('keeps data', verify);";
  match(failures('a.spec.ts', before, null), /Regression file/);
  match(failures('a.spec.ts', before, "it('unrelated', verify);"), /Regression case/);
  for (const skip of ['skip', 'only', 'todo', 'skipIf']) {
    match(failures('a.spec.ts', '', 'it.' + skip + "('lost', verify);"), /Disabled/);
  }
  const config = 'module.exports = {coverageThreshold: {global: {lines: 50}}};';
  match(failures('jest.config.js', config, config.replace('50', '20')), /coverage/);
  deepEqual(checkChange('a.spec.ts', before, before + "\nit('also works', verify);"), []);
});
