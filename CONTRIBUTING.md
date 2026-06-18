# Contributing

Thanks for considering a contribution — this is a small extension, so the bar
is intentionally low.

## Ways to help

- Report bugs or rough edges in [Issues](../../issues).
- Suggest a subcommand or UX improvement.
- Add a test case in `test/core.test.cjs` for any new parser behavior.

## Developing

```bash
git clone <your-fork-url>
cd pi-git-branch-switcher
npm test          # must pass before a PR
```

Keep the Git **parsing/formatting logic in `core.cjs`** (no I/O, easily
testable) and the Pi **command wiring in `index.ts`**.

## Pull requests

1. Fork and create a descriptively named branch off `main`.
2. Make your change; add a test if you touched `core.cjs`.
3. Ensure `npm test` passes.
4. Open a PR describing **what** changed and **why**.

Keep commits focused. By contributing you agree your changes are licensed under
the project's [MIT license](LICENSE).
