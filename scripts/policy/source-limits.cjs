const path = require('node:path');
const extensions = /\.(tsx?|jsx?|[mc][jt]s|css|scss|py|sh|swift|kt|java|gradle)$/;
const ts = require('typescript');
const script = /\.[cm]?[jt]sx?$/;
const testFile = /(?:^|\/)(?:tests|__tests__|__mocks__)\/|\.(?:spec|test)\./;

function classify(file, content = '') {
  file = file.replaceAll('\\', '/');
  const name = path.posix.basename(file);
  if (/^(page|layout)\.[jt]sx?$/.test(name)) return ['Page shell', 100];
  if (!testFile.test(file) && /\.[jt]sx?$/.test(file) && /export\s+default\s+(?:async\s+)?function\s+\w+Page\b/.test(content)) return ['Page shell', 100];
  if (/(^|\/)hooks\//.test(file) || /^use[A-Z]/.test(name)) return ['Hook', 150];
  if (/(^|\/)(utils|helpers)\//.test(file) && /\.[cm]?[jt]sx?$/.test(file)) return ['Utility', 150];
  const test = testFile.test(file);
  if (!test && (/\.[jt]sx$/.test(name) || /(^|\/)components\/.*\.[mc]?[jt]s$/.test(file))) return ['UI component', 150];
  if ((file.startsWith('backend/') && /\/(controllers|handlers)\//.test(file)) ||
      /^route\.[jt]sx?$/.test(name)) return ['Backend handler', 200];
  if (test) return ['Test', 250];
  if (content && script.test(file)) {
    const tree = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true);
    let hook = false;
    let handler = false;
    function visit(node) {
      if (ts.isFunctionLike(node) && node.body) {
        const id = node.name?.text || node.parent.name?.text || '';
        if (/^use[A-Z]/.test(id)) hook = true;
        if (file.startsWith('backend/')) {
          const [request, response] = node.parameters;
          if (node.parameters.length === 2 && /^_?(req|request)$/i.test(request?.name?.text) && /^_?(res|response)$/i.test(response?.name?.text)) handler = true;
          if (ts.isCallExpression(node.parent) && /\.(get|post|put|delete|patch|all)$/.test(node.parent.expression.getText())) handler = true;
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(tree);
    if (hook) return ['Hook', 150];
    if (handler) return ['Backend handler', 200];
  }
  return ['Source', 250];
}

function excluded(file) {
  return /(^|\/)(node_modules|Pods|\.next)\//.test(file) && !/(^|\/)src\//.test(file);
}
function maintained(file) {
  return extensions.test(file) && (!/(^|\/)(dist|build|node_modules|\.next|Pods)\//.test(file) || /(^|\/)src\//.test(file));
}
function physicalLines(text) {
  return text ? text.split(/\r\n?|\n/).length - Number(/[\r\n]$/.test(text)) : 0;
}
function violation(file, content, oldFile = file) {
  const [kind, limit] = classify(file, content);
  const maximum = maintained(oldFile) && !excluded(oldFile) ? Math.min(limit, classify(oldFile)[1]) : limit;
  const lines = physicalLines(content);
  if (lines > maximum) return file + ' (' + kind + ') ' + lines + ' > ' + maximum;
}
function checkChange(file, before, after, oldFile = file) {
  const errors = [];
  if (after !== null && extensions.test(file) && (!maintained(file) || excluded(file))) {
    errors.push('Tracked source cannot claim a generated exclusion');
  }
  if (after !== null && /(?:part|chunk|segment)[._-]?\d+\.[cm]?[jt]sx?$/i.test(file) && !before) {
    errors.push('Numbered split needs a cohesive named responsibility');
  }
  if (/(?:^|\/)(?:jest|vitest|playwright)\.config\./.test(oldFile) && before &&
      (after === null || oldFile !== file || before !== after)) {
    const settings = text => {
      const tree = ts.createSourceFile(file, text || '', ts.ScriptTarget.Latest, true);
      const values = [];
      function visit(node) {
        if (ts.isPropertyAssignment(node) && /^(coverage|collectCoverage|testMatch|testRegex|testPathIgnore|include|exclude|projects|roots|grep|testDir)/i.test(node.name.text)) {
          values.push(node.getText());
        }
        ts.forEachChild(node, visit);
      }
      visit(tree);
      return values;
    };
    if (after === null || file !== oldFile || JSON.stringify(settings(before)) !== JSON.stringify(settings(after))) {
      errors.push('Test discovery or coverage policy changed');
    }
  }
  if (testFile.test(oldFile) && before && (after === null || !testFile.test(file))) errors.push('Regression file removed');
  if (after === null) return errors;
  const directives = /(?:\/\/|\/\*|#|<!--)\s*(?:eslint-disable|@ts-(?:ignore|nocheck|expect-error)|@knipignore|jscpd:ignore|(?:istanbul|c8|v8)\s+ignore|(?:ui-guard|design-token)-ignore|noinspection)\b/i;
  const { newFindings } = require('../git/esparex/diff-scope');
  const suppressed = text => text.split('\n').filter(line => directives.test(line));
  if (newFindings(suppressed(after), suppressed(before || '')).length) errors.push('New suppression');
  if (!script.test(file)) return errors;
  const inspect = text => {
    const tree = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    const cases = [];
    const disabled = [];
    const packed = [];
    function visit(node) {
      if (ts.isSourceFile(node) || ts.isBlock(node)) {
        let previousLine = -1;
        for (const statement of node.statements) {
          const index = tree.getLineAndCharacterOfPosition(statement.getStart()).line;
          if (index === previousLine) packed.push(statement.getText());
          previousLine = tree.getLineAndCharacterOfPosition(statement.end).line;
        }
      }
      if (testFile.test(file) && ts.isCallExpression(node)) {
        const call = node.expression.getText().replace(/\s/g, '');
        if (/^(?:[xf](?:it|describe|test)|(?:it|test|describe)(?:\.describe)?\.(?:skip|only|todo|fixme|skipIf|runIf))\b/.test(call)) disabled.push(call);
        if (/^(?:it|test)(?:\.(?:concurrent|each|serial))?(?:\(|$)/.test(call) && node.arguments[0]) cases.push(node.arguments[0].getText());
      }
      ts.forEachChild(node, visit);
    }
    visit(tree);
    return { cases, disabled, packed };
  };
  const old = inspect(before || '');
  const next = inspect(after);
  if (newFindings(old.cases, next.cases).length) errors.push('Regression case removed');
  if (newFindings(next.disabled, old.disabled).length) errors.push('Disabled or focused test');
  if (newFindings(next.packed, old.packed).length) errors.push('Packed statements');
  return errors;
}
module.exports = { checkChange, classify, excluded, maintained, physicalLines, violation };
