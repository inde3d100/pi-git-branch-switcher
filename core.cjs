function parseBranches(output) {
  return String(output || '')
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      const current = line.startsWith('*');
      let raw = line.replace(/^\*?\s*/, '').trim();

      if (raw.includes(' -> ')) return null;

      if (raw.startsWith('remotes/')) {
        raw = raw.slice('remotes/'.length);
        return { name: raw, type: 'remote', current, displayName: raw };
      }

      if (raw.startsWith('(HEAD detached')) {
        return { name: raw, type: 'detached', current, displayName: raw };
      }

      return { name: raw, type: 'local', current, displayName: raw };
    })
    .filter(Boolean);
}

function parseStatus(output) {
  const lines = String(output || '')
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);
  return { dirty: lines.length > 0, changedFiles: lines.length };
}

function formatBranchLabel(branch) {
  const prefix = branch.current ? '●' : ' ';
  const suffix = branch.type === 'remote' ? ' [remote]' : branch.type === 'detached' ? ' [detached]' : '';
  return `${prefix} ${branch.displayName || branch.name}${suffix}`;
}

function currentBranch(branches) {
  return branches.find((branch) => branch.current) || null;
}

module.exports = {
  parseBranches,
  parseStatus,
  formatBranchLabel,
  currentBranch,
};
