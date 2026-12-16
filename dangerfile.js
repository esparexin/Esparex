// Run in text-only mode. No GitHub write token or duplicated thresholds.
const { danger, fail, message } = require('danger');
const result = require('node:child_process').spawnSync(process.execPath, ['scripts/guard-pr-quality.js'], { encoding: 'utf8' });
if (result.status !== 0) {
  fail(result.stderr || result.error?.message || 'PR quality guard failed');
} else {
  message(result.stdout);
}
const changed = [...danger.git.created_files, ...danger.git.modified_files, ...danger.git.deleted_files];
if (changed.some(file => file.startsWith('packages/contracts/'))) {
  message('Review DTO compatibility, migrations, consumers and Playwright fixtures against the contract checklist.');
}
if (changed.some(file => file.startsWith('apps/'))) {
  message('Verify the PR checklist includes keyboard, focus, screen reader and mobile evidence.');
}
