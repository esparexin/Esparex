#!/usr/bin/env node
/**
 * Shared diff-scope helper for staged-only validators (DECISION-GATE C-4).
 *
 * Staged-only validators must not be vacuous:
 *  - pre-commit / local: diff the staged index (`git diff --cached`)
 *  - CI (CI=true): diff the merge-base (`git merge-base HEAD <base>`)..HEAD,
 *    because CI checkouts have no staged index.
 *
 * A main push checks the full pushed range even when origin/main equals HEAD.
 */
'use strict';

const { execFileSync, spawnSync } = require('node:child_process');
const { readFileSync } = require('node:fs');

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

function resolveMergeBase(cwd = process.cwd(), ref) {
  if (!ref && process.env.GITHUB_BASE_REF) ref = `origin/${process.env.GITHUB_BASE_REF}`;
  if (!ref && process.env.GITHUB_EVENT_NAME === 'push' && process.env.GITHUB_REF === 'refs/heads/main') {
    const { before } = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
    if (!before || /^0+$/.test(before)) throw new Error('Missing previous main commit');
    ref = before;
  }
  // Never silently reduce a multi-commit review to HEAD~1 or an empty diff.
  return git(cwd, 'merge-base', 'HEAD', '--', ref || 'origin/main');
}

/**
 * Returns the list of changed files relevant to the validator.
 * In CI: merge-base diff. Otherwise: staged index (pre-commit).
 */
function getChangedFiles(cwd, diffFilter = 'ACMR') {
  const base = process.env.CI === 'true' ? resolveMergeBase(cwd) : null;
  const range = base ? base + '...HEAD' : '--cached';
  const out = git(cwd, 'diff', '--name-only', '--diff-filter=' + diffFilter, range);
  return {
    files: out.split('\n').filter(Boolean),
    scope: base ? 'ci:merge-base (' + base.slice(0, 8) + ')...HEAD' : 'staged',
  };
}

const policy = require('../../../.agents/policy_engine/POLICY_ENGINE.json');
const { highRiskPaths } = require('../../../.agents/governance/CANONICAL_OWNERSHIP_REGISTRY.json');
const { matchHighRisk } = require('./scope-evidence');

function verificationPlan(files, config = policy) {
  const { workspaces, risk_factors: risk, verification_profiles: profiles, change_rules: rules } = config;
  const checks = new Set();
  const rows = new Set();
  const selected = new Set();
  const affected = new Set();
  const stack = new Set();
  function include(name) {
    if (selected.has(name)) return;
    const profile = profiles[name];
    if (!profile?.gates?.length || stack.has(name)) throw new Error('Invalid verification profile: ' + name);
    stack.add(name);
    if (profile.extends) include(profile.extends);
    stack.delete(name);
    selected.add(name);
    for (const gate of profile.gates) checks.add(gate);
  }
  function visit(name) {
    if (affected.has(name)) return;
    affected.add(name);
    include(rules.find(rule => rule.workspace_target === name)?.profile);
    for (const consumer of workspaces[name].dependents) visit(consumer);
  }
  const changes = files.map(input => {
    const file = input.replaceAll('\\', '/').replace(/^\.\//, '');
    const workspace = Object.keys(workspaces).find(name => matchHighRisk(file, [workspaces[name].path]));
    const override = risk.file_type_overrides.find(item => file.endsWith(item.extension));
    const rule = rules.find(item => item.trigger && item.trigger !== 'documentation' && matchHighRisk(file, item.trigger.split(', '))) ||
      rules.find(item => override && item.trigger === 'documentation') ||
      rules.find(item => workspace && item.workspace_target === workspace);
    const critical = matchHighRisk(file, highRiskPaths) || risk.critical_paths.some(item => matchHighRisk(file, [item.pattern])) ||
      risk.sensitive_terms.some(term => file.toLowerCase().includes(term));
    const level = critical ? 'high' : rule?.resolved_risk || override?.forced_risk || rule?.default_risk || 'high';
    const profile = rule?.profile || 'shared';
    include(profile);
    if (workspace && level !== 'trivial') visit(workspace);
    if (level === 'high') include('shared');
    for (const [name, surface] of Object.entries(config.verification_matrix.surfaces)) {
      if (matchHighRisk(file, config.verification_matrix.selectors[name])) for (const row of surface.rows) rows.add(row);
    }
    return { file, workspace, profile, risk: level };
  });
  return { changes, affected: [...affected], profiles: [...selected], checks: [...checks], rows: [...rows] };
}

// Keep the repository gate on every push. Narrow only leaf UI and isolated test edits.
function verificationCommands(files) {
  const gate = ['run', 'repo:gate'];
  const full = [gate, ['run', 'type-check'], ['test']];
  if (!files.length) return full;
  const { workspaces } = policy;
  const plan = verificationPlan(files);
  const selected = new Map();
  for (const { file, workspace: name, risk, profile } of plan.changes) {
    if (risk === 'high') return full;
    if (file.endsWith('.md')) continue;
    if (!name || !plan.checks.includes('type-check') || !plan.checks.includes('test')) return full;
    const workspace = workspaces[name];
    const relative = file.slice(workspace.path.length - 2);
    const test = /^src\/__tests__\/[\w./-]+\.(spec|test)\.tsx?$/.test(relative);
    const component = profile === 'frontend' && workspace.owner === 'frontend' && workspace.dependents.length === 0 &&
      /^src\/components\/[\w/-]+\.tsx$/.test(relative);
    if (!test && !component) return full;
    const manifest = require('../../../' + workspace.path.slice(0, -2) + 'package.json');
    if (manifest.name !== name || !manifest.scripts?.test || !manifest.scripts['type-check']) return full;
    if (!selected.has(name)) selected.set(name, new Set());
    if (component) selected.set(name, null);
    else selected.get(name)?.add(relative);
  }

  const commands = [gate];
  for (const [name, tests] of selected) {
    commands.push(['run', 'type-check', '-w', name]);
    const run = ['test', '-w', name];
    if (tests) {
      run.push('--');
      if (workspaces[name].owner !== 'frontend') run.push('--runTestsByPath');
      run.push(...tests);
    }
    commands.push(run);
  }
  return commands;
}

// Git supplies the actual advertised remote tip, including when the tracking ref is stale.
function pushPlan(cwd, input) {
  if (!input.trim()) return []; // Git has no eligible updates (including rejected pushes).
  const head = git(cwd, 'rev-parse', 'HEAD');
  const files = new Set();
  let full = false;
  for (const line of input.trim().split(/\r?\n/)) {
    const fields = line.split(' ');
    const [local, tip, remote, old] = fields;
    if (fields.length !== 4 || ![tip, old].every(id => /^[a-f0-9]{40}$/.test(id))) {
      throw new Error('Invalid Git pre-push input');
    }
    if (/^0+$/.test(tip)) continue; // Ref deletion has no source tree.
    if (tip !== head) throw new Error('Check out the commit being pushed before verifying HEAD.');
    const created = /^0+$/.test(old);
    if (!created) {
      const ancestor = spawnSync('git', ['merge-base', '--is-ancestor', old, head], { cwd });
      if (ancestor.status !== 0) {
        throw new Error('Remote tip changed. Fetch and synchronize the branch before pushing.');
      }
    }
    if (local !== remote || !remote.startsWith('refs/heads/') || remote === 'refs/heads/main') full = true;
    if (full) continue;
    const base = created ? resolveMergeBase(cwd, 'origin/main') : old;
    const diff = git(cwd, 'diff', '--no-renames', '--name-status', '-z', base, head, '--');
    const entries = diff.split('\0');
    for (let i = 0; i < entries.length - 1; i += 2) {
      if (!['A', 'M'].includes(entries[i])) full = true;
      const file = entries[i + 1];
      files.add(file);
      // A component name alone cannot distinguish a layout edit from a sensitive mutation.
      if (/^apps\/(web|admin)\/src\/components\/.*\.tsx$/.test(file)) {
        const patch = git(cwd, 'diff', '--no-ext-diff', '-U0', base, head, '--', file);
        const hunks = patch.split(/^@@.*@@.*$/m).slice(1);
        if (!hunks.length || !hunks.every(hunk => {
          const lines = hunk.split('\n').filter(line => /^[+-]/.test(line));
          const normalize = line => line.slice(1).replace(/className="[^"]*"/g, 'className=""');
          return lines.length === 2 && lines[0].startsWith('-') && lines[1].startsWith('+') &&
            normalize(lines[0]) === normalize(lines[1]);
        })) full = true;
      }
    }
  }
  return verificationCommands(full ? [] : [...files]);
}

if (require.main === module) {
  const cwd = process.cwd();
  if (process.argv[2] === '--verify-mobile-skip') {
    const files = git(cwd, 'diff', '--no-renames', '--name-only', '-z', resolveMergeBase(cwd), 'HEAD').split('\0').filter(Boolean);
    if (verificationPlan(files).profiles.includes('mobile')) {
      throw new Error('Policy requires Expo checks. Include the affected workspace in mobile_check.');
    }
    process.exit(0);
  }
  if (process.argv[2] === '--plan') {
    const files = process.argv.slice(3);
    if (!files.length) throw new Error('Supply repository-relative paths to --plan');
    console.log(JSON.stringify(verificationPlan(files), null, 2));
    process.exit(0);
  }
  const commands = pushPlan(cwd, readFileSync(0, 'utf8'));
  if (commands.length && git(cwd, 'status', '--porcelain')) {
    throw new Error('Local changes would invalidate verification. Commit or set them aside before pushing.');
  }
  if (commands.length) commands.unshift(['run', 'guard:pr-quality']);
  for (const args of commands) {
    console.log('[pre-push] npm', ...args);
    execFileSync('npm', args, { cwd, stdio: 'inherit' });
  }
}

// Match each exception once so an extra copy cannot reuse an existing identity.
function newFindings(current, approved) {
  if (!Array.isArray(approved)) throw new Error('Missing finding identities');
  const remaining = [...approved];
  return current.filter(id => {
    const index = remaining.indexOf(id);
    if (index < 0) return true;
    remaining.splice(index, 1);
    return false;
  });
}

function verifyZero(policy, fields = []) {
  if (!Array.isArray(policy.identities) || policy.identities.length || fields.some(key => policy[key] !== 0)) {
    throw new Error('Expected zero findings and no approved identities: ' + fields.join(', '));
  }
}

module.exports = { verifyZero, newFindings, getChangedFiles, resolveMergeBase, verificationPlan, verificationCommands, pushPlan };
