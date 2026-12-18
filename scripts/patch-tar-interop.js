#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');

// Expo CLI 0.22 expects a default export. Modern tar provides named CommonJS
// exports. Adapt only Expo's consumers, independent of tar's internal layout.
function patchExpoTarReaders(mobile) {
  const expo = require.resolve('expo/package.json', { paths: [mobile] });
  const cli = require.resolve('@expo/cli/package.json', { paths: [path.dirname(expo)] });
  if (!require(cli).version.startsWith('0.22.')) return;

  for (const file of ['npm.js', 'tar.js']) {
    const target = path.join(path.dirname(cli), 'build/src/utils', file);
    const resolve = { paths: [path.dirname(target)] };
    const tar = require(require.resolve('tar', resolve));
    const version = require(require.resolve('tar/package.json', resolve)).version;
    const initial = fs.readFileSync(target, 'utf8');
    let source = initial;
    const original = '_interopRequireDefault(require("tar"))';
    const replacement = '{ default: require("tar") }';
    if (typeof tar.extract !== 'function') throw new Error('Expected tar.extract for Expo');
    const edits = [[original, replacement]];
    // tar 8 reads an iterable instead of returning a writable stream. Keep
    // Expo's checksum transform, filters, path rewriting and error propagation.
    if (file === 'npm.js' && version.startsWith('8.')) {
      edits.push(['transformStream, _tar().default.extract({', 'transformStream, async input => _tar().default.extract({ input,']);
    }
    for (const [before, after] of edits) {
      if (source.includes(after)) continue;
      if (!source.includes(before)) throw new Error('Review Expo tar compatibility in ' + file);
      source = source.replace(before, after);
    }
    if (source !== initial) fs.writeFileSync(target, source);
  }
}

// Metro 0.81 calls image-size as a function with paths or buffers. The patched
// 2.x API exports imageSize and accepts byte arrays only. Retire this adapter
// when the Expo SDK moves off Metro 0.81.
function patchMobileToolchain() {
  // npm links only installed workspaces. Web-only installs have no Expo toolchain.
  const mobile = path.join(rootDir, 'node_modules', '@esparex', 'apps-mobile');
  if (!fs.existsSync(path.join(mobile, 'package.json'))) return;
  patchExpoTarReaders(fs.realpathSync(mobile));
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

patchMobileToolchain();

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
