#!/usr/bin/env node
const { execSync, execFileSync } = require('child_process');
const { runStandalone, ROOT } = require('../shared');

const META = { id: 'GUARD-WIRING-001', name: 'Guard Wiring Meta-Guard (C-1)', version: '1.0.0', category: 'Governance' };

const { resolveMergeBase } = require('./diff-scope');
const { isDeepStrictEqual } = require('node:util');

function comparePolicy(file, base, next) {
  if (file.endsWith('.yml')) {
    const { parse } = require('yaml');
    const before = parse(base);
    const after = parse(next);
    if (!isDeepStrictEqual(before.on, after.on)) throw new Error('Changed mandatory workflow trigger');
    for (const [id, job] of Object.entries(before.jobs)) {
      const candidate = after.jobs?.[id];
      for (const key of ['name', 'if', 'needs', 'continue-on-error', 'strategy', 'runs-on']) {
        if (!isDeepStrictEqual(job[key], candidate?.[key])) throw new Error('Changed required job ' + id);
      }
      let position = 0;
      for (const step of job.steps || []) {
        const index = candidate.steps.findIndex((item, i) => i >= position &&
          Object.entries(step).every(([key, value]) => isDeepStrictEqual(item[key], value)) &&
          ['if', 'continue-on-error', 'shell', 'working-directory'].every(key => item[key] === step[key]));
        if (index < 0) throw new Error('Missing or weakened mandatory step ' + step.name);
        position = index + 1;
      }
    }
    return;
  }
  const before = JSON.parse(base);
  const after = JSON.parse(next);
  if (file.endsWith('package.json')) {
    for (const [key, command] of Object.entries(before.scripts || {})) {
      if (/^(guard:|repo:|test|lint|type-check|governance:|build|ci:)/.test(key) &&
          after.scripts?.[key] !== command) throw new Error('Changed required command ' + key);
    }
    return;
  }
  function compare(old, value) {
    if (Array.isArray(value)) {
      if (!Array.isArray(old) || value.some(item => !old.some(x => isDeepStrictEqual(x, item)))) {
        throw new Error('Expanded allowances in ' + file);
      }
    } else if (value && typeof value === 'object') {
      for (const [key, item] of Object.entries(value)) {
        if (key !== 'updatedAt' && key !== 'lastUpdated') compare(old?.[key], item);
      }
    } else if (value !== old && !(typeof value === 'number' && typeof old === 'number' && value <= old)) {
      throw new Error('Increased or replaced allowance in ' + file);
    }
  }
  compare(before, after);
}

function verifyIntegration() {
  const base = resolveMergeBase(ROOT);
  const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
  const files = git('diff', '--no-renames', '--name-only', '-z', base, 'HEAD').split('\0');
  for (const file of files) {
    if (/^\.github\/workflows\/(ci|codeql|playwright|governance)\.yml$|(^|\/)package\.json$|baseline\.json$/.test(file)) {
      if (!git('ls-tree', base, '--', file) && file.endsWith('package.json')) continue;
      comparePolicy(file, git('show', base + ':' + file), git('show', 'HEAD:' + file));
    }
    if (file === 'scripts/git/repo-gate.js') {
      const modules = text => [...text.matchAll(/require\(['"](\.\/esparex\/[^'"]+)/g)].map(m => m[1]);
      const current = modules(git('show', 'HEAD:' + file));
      for (const name of modules(git('show', base + ':' + file))) {
        if (!current.includes(name)) throw new Error('Missing repository check ' + name);
      }
    }
  }
}

function run(val) {
  verifyIntegration();
  try {
    const out = execSync('node scripts/enforce-guard-wiring.js', {
      cwd: ROOT, encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'],
    });
    const summary = out.split('\n').filter((l) => l.includes('/')).slice(0, 3);
    val.info(`C-1 guard wiring intact — ${summary.join('; ').replace(/[🔌✅]/gu, '').trim()}`);
  } catch (e) {
    const output = ((e.stdout || '') + (e.stderr || '')).trim();
    const violations = output.split('\n').filter((l) => l.trim().startsWith('- '));
    if (violations.length > 0) {
      for (const v of violations) val.error(`C-1 guard wiring gap: ${v.trim().replace(/^- /, '')}`);
    } else {
      val.error(`C-1 meta-guard execution failed: ${e.message}`);
    }
  }
}

if (require.main === module) {
  runStandalone(META, run);
}
module.exports = { meta: META, run, comparePolicy };
