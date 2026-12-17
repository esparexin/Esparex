#!/usr/bin/env node

/**
 * patch-tar-interop.js
 *
 * Ensures node-tar v7 CommonJS builds expose `exports.default = exports`
 * so Babel-transpiled CJS consumers (specifically `@expo/cli`) using
 * `_interopRequireDefault(require('tar'))` can resolve `_tar().default.extract()`
 * without runtime TypeError crashes, while keeping tar upgraded to secure v7+.
 */

const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');

function findTarIndexFiles(startDir) {
  const matches = [];

  function scan(currentDir) {
    if (!fs.existsSync(currentDir)) return;
    try {
      const entries = fs.readdirSync(currentDir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isDirectory()) {
          if (entry.name === 'tar') {
            for (const f of ['index.js', 'index.min.js']) {
              const target = path.join(currentDir, 'tar', 'dist', 'commonjs', f);
              if (fs.existsSync(target)) {
                matches.push(target);
              }
            }
          }
          if (entry.name === 'node_modules' || entry.name.startsWith('@')) {
            scan(path.join(currentDir, entry.name));
          }
        }
      }
    } catch {
      // ignore access errors
    }
  }

  scan(startDir);
  return matches;
}

function patchTarIndex(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const snippet = "if (typeof exports.default === 'undefined') { Object.defineProperty(exports, 'default', { enumerable: true, value: exports }); }";
    if (!content.includes(snippet)) {
      fs.appendFileSync(filePath, '\n' + snippet + '\n', 'utf8');
      console.log(`[patch-tar-interop] Patched CommonJS default export in: ${path.relative(rootDir, filePath)}`);
    }
  } catch (err) {
    console.warn(`[patch-tar-interop] Warning: failed to patch ${filePath}: ${err.message}`);
  }
}

const tarFiles = findTarIndexFiles(path.join(rootDir, 'node_modules'));
for (const file of tarFiles) {
  patchTarIndex(file);
}

// Metro 0.81 calls image-size as a function with paths or buffers. The patched
// 2.x API exports imageSize and accepts byte arrays only. Retire this adapter
// when the Expo SDK moves off Metro 0.81.
function patchMetroImageReader() {
  // npm links only installed workspaces. Web-only installs have no Expo toolchain.
  const mobile = path.join(rootDir, 'node_modules', '@esparex', 'apps-mobile');
  if (!fs.existsSync(path.join(mobile, 'package.json'))) return;
  const manifest = require.resolve('metro/package.json', { paths: [fs.realpathSync(mobile)] });
  const version = JSON.parse(fs.readFileSync(manifest, 'utf8')).version;
  if (!version.startsWith('0.81.')) return;

  const target = path.join(path.dirname(manifest), 'src/Assets.js');
  const { imageSize } = require(require.resolve('image-size', { paths: [path.dirname(target)] }));
  if (typeof imageSize !== 'function') throw new Error('Expected the image-size 2.x API for Metro');

  const source = fs.readFileSync(target, 'utf8');
  const original = 'const getImageSize = require("image-size");';
  const replacement = [
    'const { imageSize } = require("image-size");',
    'const getImageSize = input => imageSize(typeof input === "string" ? fs.readFileSync(input) : input);',
  ].join('\n');
  if (source.includes(replacement)) return;
  if (!source.includes(original)) throw new Error('Unexpected Metro asset reader. Review image-size compatibility.');
  fs.writeFileSync(target, source.replace(original, replacement));
  console.log('[postinstall] Adapted Metro 0.81 to image-size 2.x');
}

patchMetroImageReader();

// These glob 7 consumers predate the named Promise API. Keep modern callers
// untouched and retire each adapter when its owner drops the old dependency.
function adaptLegacyGlob() {
  const adapters = {
    'read-package-json@2': ['read-json.js', "require('glob')", "require('node:util').callbackify(require('glob').glob)"],
    'test-exclude@6': ['index.js', "promisify(require('glob'))", "require('glob').glob"],
    'jest-runtime@29': ['build/helpers.js', "_interopRequireDefault(require('glob'))", "{ default: require('glob') }"],
    '@jest/reporters@29': ['build/CoverageReporter.js', "_interopRequireDefault(require('glob'))", "{ default: require('glob') }"],
  };
  for (const [dir, pkg] of Object.entries(require('../package-lock.json').packages)) {
    if (!pkg.dependencies?.glob?.startsWith('^7.')) continue;
    const owner = dir.split('node_modules/').pop();
    const key = owner + '@' + pkg.version.split('.')[0];
    const adapter = /^rimraf@[23]$/.test(key)
      ? ['rimraf.js', 'require("glob")', 'Object.assign(require("node:util").callbackify(require("glob").glob), require("glob"))']
      : adapters[key];
    if (!adapter) continue;
    const [file, original, replacement] = adapter;
    const target = path.join(rootDir, dir, file);
    if (!fs.existsSync(path.join(rootDir, dir))) continue; // omitted dev dependencies
    const source = fs.readFileSync(target, 'utf8');
    if (source.includes(replacement)) continue;
    if (!source.includes(original)) throw new Error('Review glob compatibility for ' + key);
    fs.writeFileSync(target, source.replace(original, replacement));
  }
}

adaptLegacyGlob();
