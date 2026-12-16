const path = require('node:path');
const extensions = /\.(tsx?|jsx?|mjs|cjs|css|scss|py|sh|swift|kt|java|gradle)$/;
function classify(file) {
  const name = path.basename(file);
  if (/\.(spec|test)\./.test(file) || /\/(tests|__tests__|__mocks__)\//.test(file)) return ['Test', 250];
  if (/^(page|layout)\.[jt]sx$/.test(name)) return ['Page shell', 100];
  if (file.includes('/hooks/') || /^use[A-Z]/.test(name)) return ['Hook', 150];
  if (file.startsWith('backend/') && /\/(controllers|handlers)\//.test(file) || name === 'route.ts') return ['Backend handler', 200];
  if (/\.[jt]sx$/.test(file)) return ['UI component', 150];
  if (/\/(utils|helpers)\//.test(file) && file.endsWith('.ts')) return ['Utility', 150];
  return ['Source', 250];
}

function excluded(file) {
  return file.endsWith('.d.ts') || file.split('/').includes('generated');
}
function maintained(file) {
  return extensions.test(file) && !/(^|\/)(dist|build|node_modules|\.next|Pods)\//.test(file);
}
function physicalLines(text) {
  return text ? text.split('\n').length - Number(text.endsWith('\n')) : 0;
}
function allowedLines(file, previous, oldFile = file) {
  const limit = classify(file)[1];
  if (!maintained(oldFile) || excluded(oldFile)) return limit;
  const debt = Math.max(0, previous - classify(oldFile)[1]);
  return Math.max(limit, Math.min(previous, limit + debt));
}
module.exports = { classify, excluded, maintained, physicalLines, allowedLines };
