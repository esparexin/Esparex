const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
function scanTransitionalServices() {
  const dir = path.join(ROOT, 'core/src/services');
  let shims = 0;
  let facades = 0;
  let unmigrated = 0;
  const shimList = [];
  const facadeList = [];
  const unmigratedList = [];

  function walk(d) {
    if (!fs.existsSync(d)) return;
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile() && /\.(ts|js)$/.test(entry.name)) {
        const rel = path.relative(ROOT, full);
        const content = fs.readFileSync(full, 'utf8').trim();
        if (content.startsWith('export * from') || content.startsWith('export {')) {
          shims++;
          shimList.push(rel);
        } else if (content.includes('Service') && (content.includes('Facade') || content.includes('Orchestrator') || content.includes('Wrapper'))) {
          facades++;
          facadeList.push(rel);
        } else {
          unmigrated++;
          unmigratedList.push(rel);
        }
      }
    }
  }
  walk(dir);
  return { shims, facades, unmigrated, total: shims + facades + unmigrated, shimList, facadeList, unmigratedList };
}

function scanDirectories() {
  const emptyDirs = [];
  const orphanedDirs = [];

  function checkEmpty(d) {
    if (d.includes('node_modules') || d.includes('.next') || d.includes('dist') || d.includes('.git') || d.includes('graphify-out') || d.includes('.venv')) return;
    let items = [];
    try { items = fs.readdirSync(d); } catch { return; }
    if (items.length === 0) {
      emptyDirs.push(path.relative(ROOT, d));
      return;
    }
    for (const item of items) {
      const full = path.join(d, item);
      try {
        if (fs.statSync(full).isDirectory()) {
          checkEmpty(full);
        }
      } catch {
        /* ignore broken symlinks or unreadable entries */
      }
    }
  }

  checkEmpty(ROOT);

  // Check orphaned tools/templates
  const toolsTemplates = path.join(ROOT, 'tools/templates');
  if (fs.existsSync(toolsTemplates)) {
    orphanedDirs.push('tools/templates/domain-package');
  }

  return { emptyDirs, orphanedDirs };
}

module.exports = { scanTransitionalServices, scanDirectories };
