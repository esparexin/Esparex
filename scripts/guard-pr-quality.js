#!/usr/bin/env node
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { maintained, excluded, violation } = require('./policy/source-limits.cjs');

const ROOT = path.resolve(__dirname, '..');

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

const { resolveMergeBase, verifyZero, newFindings } = require('./git/esparex/diff-scope');

function changes(base, staged) {
  const args = staged ? ['--cached', base] : [base];
  const parts = git('diff', '--name-status', '-z', '-M', '-C', ...args).split('\0');
  const files = [];
  for (let i = 0; i < parts.length - 1;) {
    const status = parts[i++][0];
    const oldFile = parts[i++];
    const file = ['R', 'C'].includes(status) ? parts[i++] : oldFile;
    files.push({ file, oldFile, status });
  }
  if (!staged) {
    for (const file of git('ls-files', '--others', '--exclude-standard', '-z').split('\0').filter(Boolean)) {
      files.push({ file, oldFile: file, status: 'A' });
    }
  }
  return files;
}

const { limits: knipLimits } = require('./git/esparex/knip-validator');
function verifyPolicies(read, files) {
  for (const file of ['scripts/policy/oversized-baseline.json', 'scripts/policy/pr-quality-waivers.json']) {
    if (files.includes(file)) throw new Error('Retired size allowances prohibited: ' + file);
  }
  verifyZero(JSON.parse(read('scripts/policy/knip-baseline.json')), Object.values(knipLimits));
  verifyZero(JSON.parse(read('.jscpd-baseline.json')), ['baselinePercentage']);
  verifyZero({ identities: JSON.parse(read('eslint-baseline.json')) });
  if (JSON.parse(read('.jscpd.json')).threshold !== 0) throw new Error('jscpd threshold must be zero');
}

function lintExclusions(file, source) {
  const exclusions = [];
  function visit(node) {
    if (ts.isPropertyAssignment(node)) {
      const name = node.name.text;
      const value = node.initializer;
      if (name === 'files' || name === 'rules') {
        exclusions.push(name + ':' + value.getText());
      }
      if (name === 'ignores') {
        if (!ts.isArrayLiteralExpression(value)) throw new Error('Expected explicit ESLint ignores');
        for (const entry of value.elements) exclusions.push(entry.getText());
      }
      const level = ts.isArrayLiteralExpression(value) ? value.elements[0] : value;
      if (level?.text === 'off' || level?.text === '0') exclusions.push('off:' + name);
    }
    ts.forEachChild(node, visit);
  }
  visit(ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true));
  return exclusions;
}

const configs = ['.jscpd.json', 'knip.json', 'eslint.config.mjs', 'eslint.frontend.mjs'];
function checkScope(file, prior, current) {
  if (file.endsWith('.mjs')) {
    const added = newFindings(lintExclusions(file, current), lintExclusions(file, prior));
    const removed = newFindings(lintExclusions(file, prior), lintExclusions(file, current));
    if (removed.some(item => /^(files|rules):/.test(item))) throw new Error('Changed ESLint coverage or rule set');
    if (added.length) throw new Error('Expanded ESLint exclusions: ' + added.join(', '));
    return;
  }
  const before = JSON.parse(prior);
  const after = JSON.parse(current);
  if (file === '.jscpd.json') {
    for (const key of ['minLines', 'minTokens']) {
      if (!(after[key] > 0 && after[key] <= before[key])) throw new Error('Invalid clone sensitivity: ' + key);
    }
    for (const key of ['path', 'format']) {
      if (before[key].some(value => !after[key].includes(value))) throw new Error('Reduced clone coverage: ' + key);
    }
  } else {
    for (const [name, workspace] of Object.entries(before.workspaces)) {
      const candidate = after.workspaces[name];
      if (!candidate || JSON.stringify(workspace.entry) !== JSON.stringify(candidate.entry) ||
          workspace.project?.some(pattern => !candidate.project?.includes(pattern))) {
        throw new Error('Reduced Knip project: ' + name);
      }
    }
    for (const [key, value] of Object.entries(before.rules)) {
      if (value === 'error' && after.rules[key] !== value) throw new Error('Disabled Knip rule: ' + key);
    }
  }
  for (const key of Object.keys(after)) {
    if (!(key in before)) throw new Error('Unreviewed scan option ' + key);
  }
  function covered(key, item, previous) {
    return previous?.[key]?.some(pattern => pattern === item ||
      (key === 'ignoreDependencies' && pattern.endsWith('/*') &&
       /^@[\w.-]+\/[\w.-]+$/.test(item) && item.startsWith(pattern.slice(0, -1))));
  }
  function visit(next, previous) {
    for (const [key, value] of Object.entries(next)) {
      if (Array.isArray(value) && value.some(item => typeof item === 'string' && item.startsWith('!') &&
          !previous?.[key]?.includes(item))) throw new Error('New negative pattern in ' + key);
      if (key === 'entry' && !previous?.entry) throw new Error('New entry override');
      if (/^ignore/.test(key) && (!Array.isArray(value) || value.some(item => !covered(key, item, previous)))) {
        throw new Error(file + ' expanded exclusions: ' + key);
      }
      if (value && typeof value === 'object' && !Array.isArray(value)) visit(value, previous?.[key]);
    }
  }
  visit(after, before);
}

function run() {
  const staged = process.argv.includes('--staged');
  const absolute = !staged && process.argv.includes('--absolute');
  const read = staged ? file => git('show', ':' + file) : file => fs.readFileSync(path.join(ROOT, file), 'utf8');
  const files = git('ls-files', staged ? '-c' : '-co', '--exclude-standard', '-z').split('\0')
    .filter(file => file && (staged || fs.existsSync(path.join(ROOT, file))));
  for (const config of configs) {
    if (!files.includes(config)) throw new Error('Missing mandatory config: ' + config);
  }
  verifyPolicies(read, files);
  const sources = new Map();
  if (!staged) for (const file of files) sources.set(file, file);
  if (!absolute) {
    const base = resolveMergeBase(ROOT);
    if (!base) throw new Error('No integration merge base');
    for (const ref of new Set(staged ? [base, 'HEAD'] : [base])) {
      for (const { file, oldFile, status } of changes(ref, staged)) {
        if (/\.(?:[cm]?[jt]sx?|css|scss|py|sh|swift|kt|java|gradle)$/.test(file) || status === 'R') {
          const before = status === 'A' ? null : git('show', ref + ':' + oldFile);
          const after = status === 'D' ? null : read(file);
          const errors = require('./policy/source-limits.cjs').checkChange(file, before, after, oldFile);
          if (errors.length) throw new Error(file + ': ' + errors.join(', '));
        }
        if (status === 'D') continue;
        if (configs.includes(file)) checkScope(file, git('show', ref + ':' + file), read(file));
        if (!sources.has(file) || file !== oldFile) sources.set(file, oldFile);
      }
    }
  }
  const failures = [];
  let audited = 0;
  for (const [file, oldFile] of sources) {
    if (!maintained(file) || excluded(file)) continue;
    audited++;
    const content = read(file);
    const issue = violation(file, content, oldFile);
    if (issue) failures.push(issue);
    if (/\.tsx?$/.test(file)) {
      for (const problem of evaluateCodeComplexity(file, content)) failures.push(file + ' ' + problem);
    }
  }
  console.log('Reviewed ' + audited + ' source files. Violations ' + failures.length);
  for (const failure of failures) console.error(failure);
  if (failures.length) process.exitCode = 1;
}

if (require.main === module) run();
module.exports = { verifyPolicies, checkScope };
