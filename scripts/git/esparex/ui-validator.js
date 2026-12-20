const { spawnSync } = require('node:child_process');
const { ROOT, runStandalone } = require('../shared');

const META = {
  id: 'UI-001',
  name: 'Design System Primitive Guard',
};

const checks = [
  ['space-y-', 355, 'Stack'],
  ['max-w-7xl', 15, 'Container'],
  ['grid-cols-', 125, 'Grid'],
];

function run(val) {
  for (const [pattern, baseline, primitive] of checks) {
    const { status, stdout, stderr, error } = spawnSync(
      'git', ['grep', '-c', '-F', '-e', pattern, '--', 'apps/**/*.ts*', 'packages/**/*.ts*'],
      { cwd: ROOT, encoding: 'utf8' }
    );
    // git grep exits with 1 when no lines match.
    if (status === 1 && !error && !stderr) continue;
    if (error || status !== 0) {
      val.error(`Cannot count ${pattern}: ${error?.message || stderr || status}`);
      continue;
    }

    const count = stdout.trim().split('\n').reduce((sum, line) =>
      sum + Number(/:(\d+)$/.exec(line)?.[1]), 0);
    if (!Number.isSafeInteger(count) || count <= 0) {
      val.error(`Invalid git grep count for ${pattern}`);
    } else if (count > baseline) {
      val.error(`'${pattern}' matched ${count} lines (baseline ${baseline}). Use ${primitive} from @esparex/ui.`);
    } else {
      val.info(`'${pattern}' matched ${count} lines (baseline ${baseline})`);
    }
  }
}

if (require.main === module) {
  runStandalone(META, run);
}
module.exports = { meta: META, run };
