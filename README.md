# pi-git-branch-switcher

![license](https://img.shields.io/badge/license-MIT-blue.svg)
![pi](https://img.shields.io/badge/pi--coding--agent-extension-8b7bff.svg)
[![CI](https://github.com/inde3d100/pi-git-branch-switcher/actions/workflows/ci.yml/badge.svg)](https://github.com/inde3d100/pi-git-branch-switcher/actions/workflows/ci.yml)

A small **[Pi coding-agent](https://github.com/earendil-works/pi)** extension that lets you **switch, list, and create Git branches** from a slash command — without leaving your session.

It surfaces the current branch and working-tree status, shows an interactive branch picker, and guards against losing uncommitted changes (refuse / stash / proceed) before switching.

## What it does

- `/git-branch` (alias `/branch`) — open an interactive picker of local + remote branches.
- `/git-branch switch <name>` — switch directly to a branch by name.
- `/git-branch new <name>` — create and switch to a new branch.
- `/git-branch list` — print every branch with the current one marked.
- `/git-branch status` — print repo root, current branch, and dirty-file count.

## Install

This is a Pi extension (a directory with an `index.ts` entry point). Drop it into one of Pi's auto-discovered extension locations:

```bash
# Global (all projects)
git clone https://github.com/inde3d100/pi-git-branch-switcher.git \
  ~/.pi/agent/extensions/pi-git-branch-switcher

# …or project-local
git clone https://github.com/inde3d100/pi-git-branch-switcher.git \
  .pi/extensions/pi-git-branch-switcher
```

Then reload extensions in your session (`/reload`) and run `/git-branch`.

> No build step and no npm install required — Pi loads `index.ts` directly. The
> `@earendil-works/pi-coding-agent` type imports are provided by the Pi runtime.

## Usage

```
/git-branch                 # interactive picker (alias: /branch)
/git-branch switch main     # switch directly
/git-branch new feature/x   # create + switch
/git-branch list            # list all branches
/git-branch status          # repo + working-tree summary
```

When the tree is dirty, the picker offers three safe paths: **Cancel**, **Switch anyway**, or **Stash changes, then switch** (auto-stash with a descriptive message).

## Requirements

- [Pi coding agent](https://github.com/earendil-works/pi)
- Git on `$PATH`, invoked from inside a Git repository

## Develop

```bash
git clone https://github.com/inde3d100/pi-git-branch-switcher.git
cd pi-git-branch-switcher
npm test          # runs the hermetic core parser tests
```

The Git-interaction logic lives in `core.cjs` so it can be unit-tested without a
real repository; `index.ts` is the thin Pi command wiring.

## Project layout

```
pi-git-branch-switcher/
├── .github/
│   └── workflows/
│       └── ci.yml          # runs `npm test` on push & PR
├── test/
│   └── core.test.cjs       # hermetic parser tests (node:assert)
├── core.cjs                # branch/status parsers + formatters (no I/O)
├── index.ts                # Pi command registration + git interaction
├── package.json            # pi extension manifest + scripts
├── .gitignore
├── LICENSE
├── CHANGELOG.md
├── CONTRIBUTING.md
└── README.md
```

## License

MIT — see [LICENSE](LICENSE).
