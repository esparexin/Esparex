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
