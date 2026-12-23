// Run in text-only mode. No GitHub write token or duplicated thresholds.
const { danger, fail, message } = require('danger');
const { spawnSync } = require('node:child_process');
const guards = ['scripts/guard-pr-quality.js'];
if (process.env.GITHUB_EVENT_NAME === 'pull_request') guards.push('scripts/ci/verify-pr-description.js');
for (const guard of guards) {
  const result = spawnSync(process.execPath, [guard], { encoding: 'utf8' });
  if (result.status !== 0) fail(result.stderr || result.error?.message || guard + ' failed');
  else message(result.stdout);
}
// Human review reminders supplement blocking checks above.
const changed = [...danger.git.created_files, ...danger.git.modified_files, ...danger.git.deleted_files];
if (changed.some(file => file.startsWith('packages/contracts/'))) {
  message('Review DTO compatibility, migrations, consumers and Playwright fixtures against the contract checklist.');
}
if (changed.some(file => file.startsWith('apps/'))) {
  message('Verify the PR checklist includes keyboard, focus, screen reader and mobile evidence.');
}
