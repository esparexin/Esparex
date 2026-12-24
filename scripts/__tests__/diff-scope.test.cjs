'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { parse } = require('yaml');
const { verificationPlan, verificationCommands } = require('../git/esparex/diff-scope');
const { verifyProfiles, preserveRequirements } = require('../git/esparex/guard-wiring-validator');
const { regressionErrors } = require('../git/esparex/scope-ownership-validator');
const { checkDocuments } = require('../guard-doc-hygiene');
const policy = require('../../.agents/policy_engine/POLICY_ENGINE.json');
const workflow = parse(readFileSync('.github/workflows/ci.yml', 'utf8'));

test('shared consumers inherit checks once, including native exports', () => {
  for (const path of ['packages/contracts/src/index.ts', 'packages/design-tokens/src/index.ts']) {
    const plan = verificationPlan([path]);
    assert.ok(plan.profiles.includes('frontend'));
    assert.ok(plan.affected.includes('@esparex/apps-mobile'));
    assert.ok(plan.checks.includes('Verify native production bundles'));
    assert.equal(plan.checks.filter(check => check === 'repo:gate').length, 1);
    assert.deepEqual(verificationCommands([path]), verificationCommands([]));
  }
  assert.ok(verificationPlan(['.github/workflows/release.yml']).profiles.includes('release'));
  assert.deepEqual(verificationPlan(['README.md']).profiles, ['documentation']);
  assert.ok(!verificationPlan(['apps/admin/src/components/Table.tsx']).profiles.includes('mobile'));
});

test('sensitive and unknown changes cannot use the leaf component shortcut', () => {
  const full = verificationCommands([]);
  for (const file of ['apps/web/src/components/Wallet.tsx', 'unknown.ts']) {
    assert.deepEqual(verificationCommands([file]), full);
  }
  assert.notDeepEqual(verificationCommands(['apps/web/src/components/Table.tsx']), full);
});

test('matrix joins overlapping journeys and requires meaningful evidence for every selected ID', () => {
  const { rows } = verificationPlan(['apps/web/src/lib/api/RequestPolicy.ts']);
  assert.ok(rows.includes('keyboard_close') && rows.includes('transient_retry_semantics'));
  assert.equal(rows.filter(row => row === 'otp_verify').length, 1);
  const results = rows.map(row => row + ' PASS');
  const evidence = 'Regression Rows: ' + results.join(', ');
  assert.deepEqual(regressionErrors(rows, evidence), []);
  for (const invalid of ['irrelevant PASS', 'otp_send PASS, otp_send PASS', 'otp_send SKIP(todo)', 'otp_send SKIP(...)']) {
    assert.match(regressionErrors(rows, evidence.replace('otp_send PASS', invalid))[0], /otp_send/);
  }
  assert.deepEqual(regressionErrors(rows, evidence.replace('otp_send PASS', 'otp_send SKIP(no sandbox credentials)')), []);
  const card = verificationPlan(['apps/web/src/components/user/ad-card/AdCard.tsx']);
  assert.match(regressionErrors(card.rows, '')[0], /badge_domains/);
  assert.deepEqual(verificationPlan(['apps/admin/src/components/Table.tsx']).rows, []);
});

test('reject detached checks, ambiguous workspace rules and profile cycles', () => {
  verifyProfiles(policy, workflow);
  for (const mutate of [
    config => config.verification_profiles.mobile.gates.push('missing CI gate'),
    config => config.verification_profiles.shared.extends = 'frontend',
    config => config.change_rules.push(config.change_rules.find(rule => rule.workspace_target)),
    config => config.verification_matrix.selectors.api_retry = [],
  ]) {
    const changed = structuredClone(policy);
    mutate(changed);
    assert.throws(() => verifyProfiles(changed, workflow), /CI check|verification|selectors/);
  }
});

test('preserve mandatory rows, risk terms, triggers, PR fields and checks across changes', () => {
  preserveRequirements(policy, structuredClone(policy));
  for (const mutate of [
    config => config.verification_matrix.surfaces.overlay_auth.rows.pop(),
    config => config.workspaces['@esparex/contracts'].dependents.pop(),
    config => config.risk_factors.sensitive_terms.pop(),
    config => config.verification_matrix.selectors.api_retry.pop(),
    config => config.scope_contract.required_fields.pop(),
    config => config.verification_profiles.shared.gates.pop(),
  ]) {
    const changed = structuredClone(policy);
    mutate(changed);
    assert.throws(() => preserveRequirements(policy, changed), /Removed policy requirement/);
  }
});

test('lost skill references and missing discovery metadata are reported', () => {
  const skill = '.agents/skills/esparex-ui-ux/SKILL.md';
  const errors = checkDocuments(['AGENTS.md', skill], () => '');
  assert.ok(errors.includes('AGENTS.md must link ' + skill));
  assert.ok(errors.some(error => error.startsWith(skill + ': restore skill')));
});
