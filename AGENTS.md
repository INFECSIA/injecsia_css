# AGENTS.md — AI Coding Agent Guidelines

## Project Identity

- **Name:** !NJECS!A (`injecsia`)
- **Repository:** https://github.com/INFECSIA/injecsia_css
- **Version:** `1.3.7` ("Delta", build `3117`)
- **Author:** INFECSIA (`!NFECS!A`)
- **Runtime Dependencies:** Zero (`0`)

## Repository Layout

- `src/`: Modular native CSS layers (`foundations/`, `elements/`, `attributes/`, `states/`, `layout/`, `components/`, `animations/`, `utilities/`, `themes/`, `accessibility/`, `responsive/`, `print/`, `entries/`, `index.css`).
- `generators/`: Zero-dependency ESM utility & animation helper generators.
- `build/`: Modular bundler (`config/`, `bundlers/`, `tasks/`, `index.mjs`).
- `scripts/`: `audit.mjs`, `validate.mjs`, `clean.mjs`, `package-check.mjs`, `release.mjs`, `dev-server.mjs`.
- `dist/`: Generated distribution CSS bundles, `stats.json`, and `package.json`.
- `docs/`: Live documentation pages and generated animation registry.
- `examples/`: Standalone HTML examples referencing `dist/injecsia.css`.
- `tests/`: Modular `unit/`, `integration/`, `accessibility/`, `e2e/`, `visual/`, and `fixtures/`.

## Mandatory Verification Before Finishing Changes

```bash
npm run check
npm run package:check
```

## Non-Negotiable Constraints

1. Never introduce runtime npm dependencies.
2. Never alter the 11 `@layer injecsia.*` declaration order.
3. Keep all `--inj-*` tokens and `inj-*` class names backward-compatible.
4. Keep leaf CSS modules free of `@import` (barrel `index.css` files handle `@import` for native CSS consumers, while `build/config/entries.config.mjs` concatenates leaf files).
5. Never re-introduce legacy prefixes (`--u-`, `.u-`, or old project names).

## Related Governance Documents

- [`ARCHITECTURE.md`](ARCHITECTURE.md) — Cascade layer ordering and module pipeline
- [`PROJECT_RULES.md`](PROJECT_RULES.md) — Engineering constraints and bundle budgets
- [`DECISIONS.md`](DECISIONS.md) — Architecture Decision Records (ADRs)
- [`TASKS.md`](TASKS.md) — Completed work and roadmap backlog
- [`KNOWN_ISSUES.md`](KNOWN_ISSUES.md) — Current browser/tooling limitations
