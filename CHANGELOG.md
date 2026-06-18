# Changelog

All notable changes to this project are documented here.
This project follows [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-06-18

### Added
- Initial release.
- `/git-branch` (alias `/branch`) command with an interactive local + remote branch picker.
- `switch <name>`, `new <name>`, `list`, and `status` subcommands.
- Dirty-tree guard with three options: cancel, switch anyway, or auto-stash then switch.
- Remote branch tracking via `git switch --track`.
- Detached-HEAD awareness (refuses to switch to a detached entry).
- Hermetic `core.cjs` parser tests for branch/status parsing and label formatting.
