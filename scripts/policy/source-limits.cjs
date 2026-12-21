const path = require('node:path');
const extensions = /\.(tsx?|jsx?|[mc][jt]s|css|scss|py|sh|swift|kt|java|gradle)$/;
function classify(file) {
  const name = path.basename(file);
  if (/^(page|layout)\.[jt]sx?$/.test(name)) return ['Page shell', 100];
  if (/(^|\/)hooks\//.test(file) || /^use[A-Z]/.test(name)) return ['Hook', 150];
  if (/(^|\/)(utils|helpers)\//.test(file) && file.endsWith('.ts')) return ['Utility', 150];
  const test = /\.(spec|test)\./.test(name) || /(^|\/)(tests|__tests__|__mocks__)\//.test(file);
  if (!test && (/\.[jt]sx$/.test(name) || /(^|\/)components\/.*\.[jt]s$/.test(file))) return ['UI component', 150];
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
function allowedLines(file, previous, oldFile = file) {
  const limit = classify(file)[1];
  if (!maintained(oldFile) || excluded(oldFile) || oldFile.split('/').includes('generated')) return limit;
  const debt = Math.max(0, previous - classify(oldFile)[1]);
  return Math.max(limit, Math.min(previous, limit + debt));
}
module.exports = { classify, excluded, maintained, physicalLines, allowedLines };
