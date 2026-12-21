#!/usr/bin/env node
// PR and staged checks use the merge base. Absolute mode reports all existing debt.
// Preserve the historical quarterly census independently of the stricter per-file rule.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { classify, maintained, excluded, physicalLines, allowedLines } = require('./policy/source-limits.cjs');

const ROOT = path.resolve(__dirname, '..');

const FILE_LIMITS = [
  { type: 'Component', max: 250, test: (f) => f.endsWith('.tsx') && !f.endsWith('.spec.tsx') && !f.endsWith('.test.tsx') && !f.includes('/app/') },
  { type: 'Hook', max: 200, test: (f) => f.includes('/hooks/') || /^use[A-Z]/.test(path.basename(f)) },
  { type: 'Service', max: 300, test: (f) => f.includes('Service') && !f.includes('/screens/') && !f.includes('/components/') },
  { type: 'Controller', max: 200, test: (f) => f.includes('Controller') && !f.includes('/screens/') && !f.includes('/components/') },
  { type: 'Utility/Helper', max: 150, test: (f) => (f.includes('/utils/') || f.includes('/helpers/')) && !f.endsWith('.tsx') },
];

const ts = require('typescript');

function evaluateCodeComplexity(relFile, content) {
  const issues = [];
  let sourceFile;
  try {
    sourceFile = ts.createSourceFile(relFile, content, ts.ScriptTarget.Latest, true);
  } catch {
    return issues;
  }

  function isControlFlow(node) {
    return ts.isIfStatement(node) ||
      ts.isForStatement(node) ||
      ts.isForInStatement(node) ||
      ts.isForOfStatement(node) ||
      ts.isWhileStatement(node) ||
      ts.isDoStatement(node) ||
      ts.isSwitchStatement(node) ||
      ts.isCatchClause(node);
  }

  const MAX_CONTROL_FLOW_DEPTH = 5;
  let maxReported = false;

  function walk(node, depth) {
    const nextDepth = isControlFlow(node) ? depth + 1 : depth;
    if (nextDepth > MAX_CONTROL_FLOW_DEPTH && isControlFlow(node) && !maxReported) {
      const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart());
      issues.push(`Deep control-flow nesting depth (${nextDepth} levels) detected at line ${line + 1}. Refactor nested control flow.`);
      maxReported = true;
    }

    // Check excessive positional parameter count (>5 parameters without destructuring DTO)
    if (
      ts.isFunctionDeclaration(node) ||
      ts.isFunctionExpression(node) ||
      ts.isArrowFunction(node) ||
      ts.isMethodDeclaration(node)
    ) {
      if (node.parameters && node.parameters.length > 5) {
        const hasDestructuring = node.parameters.some((p) => ts.isObjectBindingPattern(p.name));
        if (!hasDestructuring) {
          const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart());
          issues.push(`Excessive positional parameters (${node.parameters.length} > 5) at line ${line + 1}. Pass a typed parameter DTO per Zero Primitive Obsession.`);
        }
      }
    }

    ts.forEachChild(node, (child) => walk(child, nextDepth));
  }

  walk(sourceFile, 0);
  return issues;
}

function git(...args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
}

const { resolveMergeBase, newFindings } = require('./git/esparex/diff-scope');

function changes(base, staged) {
  const args = staged ? ['--cached', base] : [base];
  const parts = git('diff', '--name-status', '-z', '-M', ...args).split('\0');
  const files = [];
  for (let i = 0; i < parts.length - 1;) {
    const status = parts[i++][0];
    const oldFile = parts[i++];
    const file = status === 'R' ? parts[i++] : oldFile;
    if (status !== 'D') files.push({ file, oldFile, status });
  }
  if (!staged) {
    for (const file of git('ls-files', '--others', '--exclude-standard', '-z').split('\0').filter(Boolean)) {
      files.push({ file, oldFile: file, status: 'A' });
    }
  }
  return files;
}

function currentQuarter() {
  const now = new Date();
  return `${now.getUTCFullYear()}-Q${1 + Math.floor(now.getUTCMonth() / 3)}`;
}

function quarterKey(q) {
  const [y, qq] = q.split('-Q').map(Number);
  return y * 4 + qq;
}


const baselinePath = 'scripts/policy/oversized-baseline.json';
function readBaseline(text) {
  const value = JSON.parse(text);
  if (!/^\d{4}-Q[1-4]$/.test(value.quarter) || quarterKey(value.quarter) > quarterKey(currentQuarter())) {
    throw new Error('Invalid census quarter');
  }
  for (const { type } of FILE_LIMITS) {
    for (const field of ['caps', 'counts']) {
      const count = value[field]?.[type];
      if (!Number.isInteger(count) || count < 0) throw new Error('Invalid census entry for ' + type);
    }
  }
  return value;
}

function verifyCensus(files, read, base) {
  const baseline = readBaseline(read(baselinePath));
  const previous = base ? readBaseline(git('show', base + ':' + baselinePath)) : baseline;
  const counts = Object.fromEntries(FILE_LIMITS.map(({ type }) => [type, 0]));
  for (const file of files) {
    if (!/\.tsx?$/.test(file) || file.endsWith('.d.ts')) continue;
    const rule = FILE_LIMITS.find(r => r.test(file));
    // Historical caps include a terminal newline in the count.
    if (rule && read(file).split('\n').length > rule.max) counts[rule.type]++;
  }
  verifyCaps(baseline, previous, counts);
  console.log('Read-only quarterly census', counts);
}

function verifyCaps(baseline, previous, counts) {
  for (const type of Object.keys(counts)) {
    const elapsed = quarterKey(currentQuarter()) - quarterKey(previous.quarter);
    const priorCap = Math.min(previous.caps[type], previous.counts[type]);
    const cap = Math.min(baseline.caps[type], baseline.counts[type], Math.floor(priorCap * (0.95 ** elapsed)));
    if (baseline.caps[type] > previous.caps[type] || baseline.counts[type] > previous.counts[type] ||
        quarterKey(baseline.quarter) < quarterKey(previous.quarter) || counts[type] > cap) {
      throw new Error(type + ' quarterly ceiling violated or baseline relaxed. Count ' + counts[type] + ', cap ' + cap);
    }
  }
}

// A diverged branch may inherit a stricter census already present on main. Keep the merge base for source comparisons and reject local policy edits.
function verifyStagedPolicy(text, baseText, headText, upstream) {
  const current = readBaseline(text);
  const prior = readBaseline(baseText);
  const head = readBaseline(headText);
  if (text === baseText && text === headText) return;

  const error = 'Census changes require a separate policy review';
  if (text !== upstream('refs/remotes/origin/main')) throw new Error(error);
  for (const previous of [prior, head]) {
    const expected = structuredClone(previous);
    expected.updatedAt = current.updatedAt;
    for (const { type } of FILE_LIMITS) {
      for (const field of ['caps', 'counts']) {
        if (current[field][type] > previous[field][type]) throw new Error(type + ' ceiling relaxed');
        expected[field][type] = current[field][type];
      }
    }
    if (JSON.stringify(expected) !== JSON.stringify(current)) throw new Error(error);
  }
  const tightened = FILE_LIMITS.some(({ type }) =>
    current.caps[type] < prior.caps[type] || current.counts[type] < prior.counts[type]);
  if (!tightened) throw new Error(error);
}

function verifyFindings(current, prior) {
  if (!Array.isArray(current.identities)) throw new Error('Missing finding identities');
  // Pre-identity policies have only aggregate ceilings during initial adoption.
  if (prior.identities !== undefined && newFindings(current.identities, prior.identities).length) {
    throw new Error('Cannot add or replace baseline identities');
  }
  for (const [key, limit] of Object.entries(prior)) {
    if (typeof limit === 'number' && (!Number.isFinite(current[key]) || current[key] > limit)) {
      throw new Error('Cannot raise baseline ' + key);
    }
  }
}

function run() {
  const staged = process.argv.includes('--staged');
  const absolute = process.argv.includes('--absolute');
  const base = absolute ? '' : resolveMergeBase(ROOT);
  if (!absolute && !base) throw new Error('No integration merge base');
  const files = git('ls-files', '-co', '--exclude-standard', '-z').split('\0').filter(file => file && (staged || fs.existsSync(path.join(ROOT, file))));
  const read = staged ? file => git('show', ':' + file) : file => fs.readFileSync(path.join(ROOT, file), 'utf8');
  for (const file of ['scripts/policy/knip-baseline.json', '.jscpd-baseline.json']) {
    const current = JSON.parse(read(file));
    for (const ref of new Set([base, staged && 'HEAD'].filter(Boolean))) {
      verifyFindings(current, JSON.parse(git('show', ref + ':' + file)));
    }
  }
  // Validate the staged baseline as well. Full census runs in CI and absolute mode.
  if (staged) {
    const policyAt = ref => git('show', ref + ':' + baselinePath);
    verifyStagedPolicy(read(baselinePath), policyAt(base), policyAt('HEAD'), policyAt);
  } else {
    verifyCensus(files, read, base);
  }
  const entries = absolute ? files.map(file => ({ file, oldFile: file, status: 'A' })) : changes(base, staged);
  // A later staged commit must also respect reductions made earlier on this branch.
  const sources = new Map();
  function include(ref, change) {
    if (!sources.has(change.file)) sources.set(change.file, []);
    sources.get(change.file).push({ ref, ...change });
  }
  for (const change of entries) include(base, change);
  if (staged && !absolute) {
    for (const change of changes('HEAD', true)) include('HEAD', change);
  }
  const failures = [];
  let audited = 0;
  for (const [file, history] of sources) {
    if (!maintained(file) || excluded(file)) continue;
    audited++;
    const content = read(file);
    const lines = physicalLines(content);
    const max = Math.min(...history.map(({ ref, oldFile, status }) => {
      const previous = status !== 'A' && maintained(oldFile)
        ? physicalLines(git('show', ref + ':' + oldFile)) : 0;
      return allowedLines(file, previous, oldFile);
    }));
    if (lines > max) failures.push(file + ' (' + classify(file)[0] + ') ' + lines + ' > ' + max);
    if (/\.tsx?$/.test(file)) {
      for (const issue of evaluateCodeComplexity(file, content)) failures.push(file + ' ' + issue);
    }
  }
  console.log('Reviewed ' + audited + ' source files. Violations ' + failures.length);
  for (const failure of failures) console.error(failure);
  if (failures.length) process.exitCode = 1;
}

if (require.main === module) run();
module.exports = { verifyFindings, readBaseline, verifyCaps, verifyStagedPolicy };
