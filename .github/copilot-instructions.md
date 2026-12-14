# !NJECS!A Copilot & AI Repository Instructions

- Framework name: **!NJECS!A** (`injecsia`), author **INFECSIA** (`!NFECS!A`).
- Zero runtime or build-time external npm dependencies (`package.json` has no `dependencies`).
- All CSS rules belong in one of the 11 `@layer injecsia.*` cascade layers.
- Use `--inj-*` custom properties and logical CSS properties (`margin-inline`, `padding-block`, `inset-inline-start`) so RTL works automatically.
- Keep `inj-` class prefix consistent across components and utilities.
- Run `npm run check` (`build`, `validate`, `audit`, `test`) after every change.
