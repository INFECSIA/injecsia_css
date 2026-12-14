# Development Guide

## Prerequisites

- Node.js >= 22 (LTS; matches `.nvmrc` and `package.json` `engines.node`)

## Common Commands

- `npm run build` — Generates utilities, builds all `dist/` CSS bundles + minified files + `stats.json` + `quality-report.json` + `dist/package.json` + `docs/assets/animations.generated.js`.
- `npm run dev` — Auto-rebuilds stale inputs and starts the hardened localhost server on `127.0.0.1:3000` redirecting `/` to `/docs/`.
- `npm run validate` — Checks CSS AST syntax, duplicate/collision rules, token cycles, `@import` resolution, and JSON validity.
- `npm run audit` — Verifies gzip budgets, SHA-256 checksums, single-source metadata, cascade layers, 107 keyframes, and accessibility invariants.
- `npm test` — Runs `tests/unit/`, `tests/integration/`, and `tests/security/` via `node --test`.
- `npm run test:a11y` — Runs real Chromium `axe-core` WCAG A/AA, computed contrast, and keyboard navigation tests.
- `npm run test:e2e` — Runs real Chromium interactive component, responsive viewport, RTL, and theme tests.
- `npm run test:perf` — Measures multi-run CSS generation/minification, gzip/brotli sizes, and Chromium style/layout metrics.
- `npm run test:visual` — Runs deterministic Chromium PNG screenshot pixel-diff verification.
- `npm run package:check` — Verifies every entry in `package.json` `exports` resolves on disk.
- `npm run check` — Runs `build`, `validate`, `audit`, `test`, and `test:perf` sequentially.
