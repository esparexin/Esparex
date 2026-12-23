const path = require('node:path');
const extensions = /\.(tsx?|jsx?|[mc][jt]s|css|scss|py|sh|swift|kt|java|gradle)$/;
function classify(file) {
  file = file.replaceAll('\\', '/');
  const name = path.posix.basename(file);
  if (/^(page|layout)\.[jt]sx?$/.test(name)) return ['Page shell', 100];
  if (/(^|\/)hooks\//.test(file) || /^use[A-Z]/.test(name)) return ['Hook', 150];
  if (/(^|\/)(utils|helpers)\//.test(file) && /\.[cm]?[jt]sx?$/.test(file)) return ['Utility', 150];
  const test = /\.(spec|test)\./.test(name) || /(^|\/)(tests|__tests__|__mocks__)\//.test(file);
  if (!test && (/\.[jt]sx$/.test(name) || /(^|\/)components\/.*\.[mc]?[jt]s$/.test(file))) return ['UI component', 150];
  if ((file.startsWith('backend/') && /\/(controllers|handlers)\//.test(file)) ||
      /^route\.[jt]sx?$/.test(name)) return ['Backend handler', 200];
  if (test) return ['Test', 250];
  return ['Source', 250];
}

function excluded(file) {
  return file.endsWith('.d.ts');
}
function maintained(file) {
  return extensions.test(file) && !/(^|\/)(dist|build|node_modules|\.next|Pods)\//.test(file);
}
function physicalLines(text) {
  return text ? text.split(/\r\n?|\n/).length - Number(/[\r\n]$/.test(text)) : 0;
}
function violation(file, content, oldFile = file) {
  const [kind, limit] = classify(file);
  const maximum = maintained(oldFile) && !excluded(oldFile) ? Math.min(limit, classify(oldFile)[1]) : limit;
  const lines = physicalLines(content);
  if (lines > maximum) return file + ' (' + kind + ') ' + lines + ' > ' + maximum;
}
module.exports = { classify, excluded, maintained, physicalLines, violation };
