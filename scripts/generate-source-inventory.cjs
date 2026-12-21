// Documentation generator; does not alter application code or governance baselines.
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const { classify, maintained, physicalLines, excluded: isExcluded } = require('./policy/source-limits.cjs');
const tracked = cp.execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
const files = tracked.filter(f => maintained(f) && fs.existsSync(path.join(root, f))).sort();
const manifests = tracked.filter(f => /(^|\/)package\.json$/.test(f));
const packages = manifests.map(f => ({ dir: path.dirname(f), ...JSON.parse(fs.readFileSync(path.join(root, f), 'utf8')) }));
const texts = new Map(files.map(f => [f, fs.readFileSync(path.join(root, f), 'utf8')]));
const deps = new Map();
const consumers = new Map(files.map(f => [f, new Set()]));
function resolveFile(base) {
  return [base, ...['.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.tsx', '/index.js'].map(s => base + s)]
    .find(f => texts.has(f));
}
function resolveImport(file, name) {
  if (name.startsWith('.')) return resolveFile(path.posix.normalize(path.posix.join(path.posix.dirname(file), name)));
  const owner = packages.filter(p => file.startsWith(p.dir + '/')).sort((a, b) => b.dir.length - a.dir.length)[0];
  if (name.startsWith('@/') && owner) return resolveFile(owner.dir + '/src/' + name.slice(2));
  const aliases = { '@core/': 'core/src/', '@shared/': 'shared/src/' };
  for (const [alias, dir] of Object.entries(aliases)) if (name.startsWith(alias)) return resolveFile(dir + name.slice(alias.length));
  const pkg = packages.find(p => name === p.name || name.startsWith(p.name + '/'));
  if (pkg) return resolveFile(pkg.dir + '/src/' + (name === pkg.name ? 'index' : name.slice(pkg.name.length + 1)));
}
for (const [file, text] of texts) {
  const found = new Set();
  if (/\.[cm]?[jt]sx?$/.test(file)) {
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    function walk(node) {
      if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) found.add(node.moduleSpecifier.text);
      if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || node.expression.getText(source) === 'require')
        && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) found.add(node.arguments[0].text);
      ts.forEachChild(node, walk);
    }
    walk(source);
  }
  deps.set(file, [...found].sort());
  for (const name of found) {
    const target = resolveImport(file, name);
    if (target) consumers.get(target).add(file);
  }
}
function layer(file, category) {
  if (category === 'Test') return 'Test';
  if (file.startsWith('packages/contracts/')) return 'Shared contract';
  if (/^(apps|packages\/(ui|mobile-ui))\//.test(file)) return 'Frontend';
  if (file.startsWith('backend/')) return 'HTTP backend';
  if (file.startsWith('core/')) return 'Domain / infrastructure';
  if (/^(shared|packages)\//.test(file)) return 'Shared';
  return 'Tooling / configuration';
}
const rows = files.map(file => {
  const [category, limit] = classify(file);
  const text = texts.get(file);
  const lines = physicalLines(text);
  const excluded = isExcluded(file);
  return { file, layer: layer(file, category), responsibility: `${category}: ${path.basename(file)}`, dependencies: deps.get(file),
    consumers: [...consumers.get(file)].sort(), contracts: deps.get(file).filter(d => d.startsWith('@esparex/contracts')),
    lines, limit, excluded, status: excluded ? 'Declaration/generated; excluded from size census' : lines > limit ? 'Over budget; behavior unverified' : 'Within size budget; behavior unverified' };
});
const cell = value => String(value).replaceAll('|', '\\|').replaceAll('\n', ' ');
const list = values => values.length ? values.map(v => '`' + v + '`').join('<br>') : 'None resolved (not proof of no runtime consumers)';
const header = `# Maintained Source File Inventory\n\nWorking tree based on ${cp.execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()}. Regenerate: \`node scripts/generate-source-inventory.cjs --markdown\`.\n\nIncludes ${rows.length} tracked and non-ignored working-tree source/style/native/tooling files. Excludes build output, dependencies and Pods; declaration/generated paths are inventoried but excluded from size debt. Lockfiles, JSON/YAML configuration, media and Markdown are not source rows. Tests, migrations, seeds and hand-maintained styles are included; no blanket fixture exemption. Counts use physical lines, including comments and blanks.\n\nClassification precedence: tests 250; page/layout 100; hooks 150; backend controllers/handlers and route.ts 200; remaining JSX/TSX 150; TS utility/helper directories 150; other maintained source 250. Filename/path classification needs human review for mixed responsibilities. Responsibility labels describe file roles, not proof of behavioral correctness.\n\nDependencies are TypeScript AST static imports/exports and literal dynamic imports/requires. Consumers resolve relative paths, common workspace aliases and source package barrels; computed imports, framework route discovery, package exports conditions, CSS imports and native build wiring need separate review. A barrel consumer does not prove use of every exported symbol. Empty consumers never authorize deletion. Shared-contract column shows direct imports only; transitive consumers are not claimed absent.\n\n| File path | Layer | Responsibility | Dependencies | Consumers | Shared contract | Line count | Status |\n|---|---|---|---|---|---|---:|---|\n`;
const markdown = process.argv.includes('--markdown');
if (markdown) process.stdout.write(header + rows.map(r => [ '`' + r.file + '`', r.layer, r.responsibility, list(r.dependencies), list(r.consumers), r.contracts.join(', ') || 'No direct import', `${r.lines} / ${r.limit}`, r.status ].map(cell).join(' | ')).map(r => '| ' + r + ' |').join('\n') + '\n');
const violations = rows.filter(r => !r.excluded && r.lines > r.limit);
const jsonOutput = process.argv.slice(2).find(arg => arg !== '--markdown');
if (jsonOutput) fs.writeFileSync(path.resolve(jsonOutput), JSON.stringify(rows, null, 2) + '\n');
(markdown ? console.error : console.log)(JSON.stringify({ files: rows.length, overBudget: violations.length, categories: violations.reduce((out, r) => { const key = r.responsibility.split(':')[0]; out[key] = (out[key] || 0) + 1; return out; }, {}) }, null, 2));
