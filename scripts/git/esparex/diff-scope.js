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

// Keep the repository gate on every push. Narrow only leaf UI and isolated test edits.
function verificationCommands(files) {
  const gate = ['run', 'repo:gate'];
  const full = [gate, ['run', 'type-check'], ['test']];
  if (!files.length) return full;
  const { workspaces, risk_factors } = require('../../../.agents/policy_engine/POLICY_ENGINE.json');
  const { highRiskPaths } = require('../../../.agents/governance/CANONICAL_OWNERSHIP_REGISTRY.json');
  const { matchHighRisk } = require('./scope-evidence');
  const risks = [...highRiskPaths, ...risk_factors.critical_paths.map(row => row.pattern)];
  const sensitive = [
    /auth|login|session|permission|role|security|token|password|otp|account|verify|credential|privacy/i,
    /payment|checkout|wallet|credit|ledger|billing|refund|invoice|balance|payout|subscription|purchase|finance/i,
    /migration|persist|database|storage|moderation|fraud|mutation|delete/i,
  ];
  const selected = new Map();
  for (const file of files) {
    if (file.endsWith('.md')) continue;
    if (matchHighRisk(file, risks) || sensitive.some(pattern => pattern.test(file))) return full;
    const match = Object.entries(workspaces).find(([, entry]) =>
      entry.path.endsWith('/**') && file.startsWith(entry.path.slice(0, -2)));
    if (!match) return full;
    const [name, workspace] = match;
    const relative = file.slice(workspace.path.length - 2);
    const test = /^src\/__tests__\/[\w./-]+\.(spec|test)\.tsx?$/.test(relative);
    const component = workspace.owner === 'frontend' && workspace.dependents.length === 0 &&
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

module.exports = { verifyZero, newFindings, getChangedFiles, resolveMergeBase, verificationCommands, pushPlan };
