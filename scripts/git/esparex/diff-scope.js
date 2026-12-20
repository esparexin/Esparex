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

const { execFileSync } = require('node:child_process');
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

module.exports = { getChangedFiles, resolveMergeBase };
