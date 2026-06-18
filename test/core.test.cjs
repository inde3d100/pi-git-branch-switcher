const assert = require('node:assert/strict');
const core = require('../core.cjs');

function run(name, fn) {
  try {
    fn();
    console.log(`ok - ${name}`);
  } catch (error) {
    console.error(`not ok - ${name}`);
    throw error;
  }
}

run('parseBranches detects current, local, and remote branches', () => {
  const output = `  develop\n* main\n  remotes/origin/HEAD -> origin/main\n  remotes/origin/feature/demo\n`;

  assert.deepEqual(core.parseBranches(output), [
    { name: 'develop', type: 'local', current: false, displayName: 'develop' },
    { name: 'main', type: 'local', current: true, displayName: 'main' },
    { name: 'origin/feature/demo', type: 'remote', current: false, displayName: 'origin/feature/demo' },
  ]);
});

run('parseBranches handles detached HEAD marker', () => {
  const output = `* (HEAD detached at abc1234)\n  main\n`;

  assert.deepEqual(core.parseBranches(output), [
    { name: '(HEAD detached at abc1234)', type: 'detached', current: true, displayName: '(HEAD detached at abc1234)' },
    { name: 'main', type: 'local', current: false, displayName: 'main' },
  ]);
});

run('parseStatus counts changed files and reports clean state', () => {
  assert.deepEqual(core.parseStatus(''), { dirty: false, changedFiles: 0 });
  assert.deepEqual(core.parseStatus(' M README.md\n?? new.txt\n'), { dirty: true, changedFiles: 2 });
});

run('formatBranchLabel marks current and remote branches', () => {
  assert.equal(
    core.formatBranchLabel({ name: 'main', type: 'local', current: true, displayName: 'main' }),
    '● main'
  );
  assert.equal(
    core.formatBranchLabel({ name: 'origin/demo', type: 'remote', current: false, displayName: 'origin/demo' }),
    '  origin/demo [remote]'
  );
});

console.log('All core tests passed');
