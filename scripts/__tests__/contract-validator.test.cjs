const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mongoViolations } = require('../git/esparex/contract-validator');

const check = source => mongoViolations('scripts/client.ts', source);
const config = "import driver from '../core/src/config/db/driver-options.json';";

test('connections use the canonical options through bound configuration and spreads', () => {
  assert.deepEqual(check(config + `
    const options = { ...driver, maxPoolSize: 5 };
    mongoose.createConnection();
    mongoose.createConnection(uri, options);
    new MongoClient(uri, { ...options, auth });
    mongoose.connect(uri, driver);
  `), []);
});

test('missing, shadowed or overridden driver options fail even with an unused import', () => {
  for (const source of [
    'new MongoClient(uri);',
    'mongoose.connect(uri, { ignoreUndefined: true });',
    'mongoose.createConnection(uri, { ...driver, ignoreUndefined: false });',
    'const options = { ...driver, ...external }; new MongoClient(uri, options);',
    'new MongoClient(uri, { ...driver, ["ignoreUndefined"]: false });',
  ]) assert.equal(check(config + source).length, 1);
});

test('transport declarations need actual contract references, including aliases and local composition', () => {
  const { schemaOrigins } = require('../enforce-validation-ssot');
  const path = require('node:path');
  const audit = source => schemaOrigins(new Map([
    [path.resolve('packages/contracts/src/index.ts'), 'export const saveSchema = z.object({}); export interface SaveDTO { id: string; count: number }'],
    [path.resolve('apps/mobile/src/schemas/save.ts'), source],
  ]));
  const imported = "import { saveSchema as base } from '@esparex/contracts';";
  const local = 'export const saveSchema = z.object({name:z.string()});';
  for (const invalid of [
    'export interface AnotherDTO { count:number; id:string }',
    '// @esparex/contracts\n' + local, imported + local, imported + 'export interface SaveDTO { name: string }',
    imported + 'export const saveSchema = z.object({base:z.string()});',
    imported + 'export const saveSchema = ((base) => base)(z.string());',
    "import { bogus } from '@esparex/contracts'; export const missingSchema = bogus;",
  ]) assert.equal(audit(invalid).length, 1, invalid);
  assert.deepEqual(audit(imported + 'const fields = base.shape; export const saveSchema = z.object({...fields});'), []);
});

test('mandatory dependency rules reject deep utility and provider imports', () => {
  const { forbidden } = require('../../.dependency-cruiser');
  for (const rule of forbidden) assert.equal(rule.severity, 'error', rule.name);
  const target = name => new RegExp(forbidden.find(rule => rule.name === name).to.path);
  assert.match('shared/src/private.ts', target('no-new-legacy-shared-imports'));
  assert.doesNotMatch('shared/src/index.ts', target('no-new-legacy-shared-imports'));
  assert.match('node_modules/redis/index.js', target('domain-cannot-import-infrastructure-or-adapters'));
});
