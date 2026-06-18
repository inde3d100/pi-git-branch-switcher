import type { ExtensionAPI, ExtensionCommandContext } from "@earendil-works/pi-coding-agent";

// eslint-disable-next-line @typescript-eslint/no-var-requires
const core = require("./core.cjs");

type GitResult = { stdout: string; stderr: string; code: number };
type Branch = { name: string; type: "local" | "remote" | "detached"; current: boolean; displayName: string };

type RepoInfo = {
  root: string;
  branches: Branch[];
  status: { dirty: boolean; changedFiles: number };
  current: Branch | null;
};

async function git(pi: ExtensionAPI, args: string[]): Promise<GitResult> {
  return (await pi.exec("git", args)) as GitResult;
}

function firstLine(text: string): string {
  return String(text || "").split(/\r?\n/).find(Boolean) || "";
}

function cleanRemoteBranchName(remoteName: string): string {
  return remoteName.replace(/^[^/]+\//, "");
}

function validNewBranchName(name: string): boolean {
  return /^[A-Za-z0-9._/-]+$/.test(name) && !name.includes("..") && !name.startsWith("-") && !name.endsWith("/");
}

async function loadRepo(pi: ExtensionAPI): Promise<RepoInfo | null> {
  const root = await git(pi, ["rev-parse", "--show-toplevel"]);
  if (root.code !== 0) return null;

  const branchOutput = await git(pi, ["branch", "--all", "--no-color"]);
  const statusOutput = await git(pi, ["status", "--porcelain"]);
  const branches = core.parseBranches(branchOutput.stdout) as Branch[];
  return {
    root: root.stdout.trim(),
    branches,
    status: core.parseStatus(statusOutput.stdout),
    current: core.currentBranch(branches),
  };
}

function repoSummary(repo: RepoInfo): string {
  return [
    `Repo: ${repo.root}`,
    `Current: ${repo.current?.displayName ?? "unknown"}`,
    `Status: ${repo.status.dirty ? `${repo.status.changedFiles} changed file(s)` : "clean"}`,
  ].join("\n");
}

function branchListText(repo: RepoInfo): string {
  return [repoSummary(repo), "", "Branches:", ...repo.branches.map((branch) => core.formatBranchLabel(branch))].join("\n");
}

async function maybeHandleDirty(pi: ExtensionAPI, ctx: ExtensionCommandContext, repo: RepoInfo): Promise<"proceed" | "stashed" | "cancel"> {
  if (!repo.status.dirty) return "proceed";
  if (!ctx.hasUI) {
    ctx.ui.notify(`Refusing to switch: ${repo.status.changedFiles} uncommitted change(s).`, "warning");
    return "cancel";
  }

  const choice = await ctx.ui.select(`${repo.status.changedFiles} uncommitted change(s). Switch branch?`, [
    "Cancel",
    "Switch anyway",
    "Stash changes, then switch",
  ]);

  if (choice === "Switch anyway") return "proceed";
  if (choice === "Stash changes, then switch") {
    const stash = await git(pi, ["stash", "push", "-u", "-m", "pi git-branch auto-stash"]);
    if (stash.code !== 0) {
      ctx.ui.notify(`Stash failed: ${firstLine(stash.stderr || stash.stdout)}`, "error");
      return "cancel";
    }
    return "stashed";
  }
  return "cancel";
}

async function switchToBranch(pi: ExtensionAPI, ctx: ExtensionCommandContext, repo: RepoInfo, branch: Branch | string): Promise<void> {
  const target = typeof branch === "string" ? branch : branch.name;
  const branchType = typeof branch === "string" ? "local" : branch.type;

  if (branchType === "detached") {
    ctx.ui.notify("Cannot switch to detached HEAD entry.", "warning");
    return;
  }

  const dirtyChoice = await maybeHandleDirty(pi, ctx, repo);
  if (dirtyChoice === "cancel") return;

  const args = branchType === "remote" ? ["switch", "--track", target] : ["switch", target];
  const result = await git(pi, args);
  if (result.code !== 0) {
    ctx.ui.notify(`Branch switch failed: ${firstLine(result.stderr || result.stdout)}`, "error");
    return;
  }

  const stashNote = dirtyChoice === "stashed" ? " Stashed previous changes." : "";
  ctx.ui.notify(`Switched to ${branchType === "remote" ? cleanRemoteBranchName(target) : target}.${stashNote}`, "info");
}

async function createBranch(pi: ExtensionAPI, ctx: ExtensionCommandContext, name: string): Promise<void> {
  if (!validNewBranchName(name)) {
    ctx.ui.notify("Invalid branch name. Use letters, numbers, '.', '_', '/', and '-'.", "warning");
    return;
  }
  const repo = await loadRepo(pi);
  if (!repo) {
    ctx.ui.notify("Not inside a Git repository.", "warning");
    return;
  }
  const dirtyChoice = await maybeHandleDirty(pi, ctx, repo);
  if (dirtyChoice === "cancel") return;
  const result = await git(pi, ["switch", "-c", name]);
  if (result.code !== 0) {
    ctx.ui.notify(`Create branch failed: ${firstLine(result.stderr || result.stdout)}`, "error");
    return;
  }
  ctx.ui.notify(`Created and switched to ${name}${dirtyChoice === "stashed" ? ". Stashed previous changes." : "."}`, "info");
}

async function showSelector(pi: ExtensionAPI, ctx: ExtensionCommandContext, repo: RepoInfo): Promise<void> {
  if (repo.branches.length === 0) {
    ctx.ui.notify("No branches found.", "warning");
    return;
  }

  pi.sendMessage({ customType: "git-branch", content: repoSummary(repo), display: true });
  const items = repo.branches.map((branch) => core.formatBranchLabel(branch));
  const selected = await ctx.ui.select("Switch Git branch", items);
  if (!selected) return;
  const index = items.indexOf(selected);
  const branch = repo.branches[index];
  if (!branch || branch.current) return;
  await switchToBranch(pi, ctx, repo, branch);
}

function commandHandler(pi: ExtensionAPI) {
  return async (args: string, ctx: ExtensionCommandContext) => {
    const parts = (args || "").trim().split(/\s+/).filter(Boolean);
    const subcommand = parts[0];

    if (subcommand === "new") {
      const name = parts[1];
      if (!name) {
        ctx.ui.notify("Usage: /git-branch new <branch-name>", "warning");
        return;
      }
      await createBranch(pi, ctx, name);
      return;
    }

    const repo = await loadRepo(pi);
    if (!repo) {
      ctx.ui.notify("Not inside a Git repository.", "warning");
      return;
    }

    if (!subcommand || subcommand === "select") {
      await showSelector(pi, ctx, repo);
      return;
    }

    if (subcommand === "status") {
      pi.sendMessage({ customType: "git-branch", content: repoSummary(repo), display: true });
      return;
    }

    if (subcommand === "list") {
      pi.sendMessage({ customType: "git-branch", content: branchListText(repo), display: true });
      return;
    }

    if (subcommand === "switch") {
      const name = parts.slice(1).join(" ");
      if (!name) {
        ctx.ui.notify("Usage: /git-branch switch <branch>", "warning");
        return;
      }
      const branch = repo.branches.find((candidate) => candidate.name === name || candidate.displayName === name);
      await switchToBranch(pi, ctx, repo, branch || name);
      return;
    }

    ctx.ui.notify("Usage: /git-branch [status|list|switch <branch>|new <branch>]", "warning");
  };
}

export default function gitBranchSwitcher(pi: ExtensionAPI) {
  const handler = commandHandler(pi);
  const completions = (prefix: string) => {
    const commands = ["status", "list", "switch", "new"];
    return commands.filter((command) => command.startsWith(prefix)).map((command) => ({ value: command, label: command }));
  };

  pi.registerCommand("git-branch", {
    description: "Show and switch Git branches in the active repository",
    getArgumentCompletions: completions,
    handler,
  });

  pi.registerCommand("branch", {
    description: "Alias for /git-branch",
    getArgumentCompletions: completions,
    handler,
  });
}
