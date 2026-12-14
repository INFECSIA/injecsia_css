# Development Guide

## Prerequisites

- Node.js >= 18 (Node 22 recommended; see `.nvmrc`)

## Common Commands

- `npm run build` — Generates utilities, builds all `dist/` CSS bundles + minified files + `stats.json` + `dist/package.json` + `docs/assets/animations.generated.js`.
- `npm run dev` — Starts the zero-dependency static server on `0.0.0.0:3000` redirecting `/` to `/docs/`.
- `npm run validate` — Checks brace/quote/comment balance, `@import` resolution, and JSON validity across `src/` and root configs.
- `npm run audit` — Verifies gzip budgets, cascade layers, 107 keyframes, and accessibility invariants.
- `npm test` — Runs `tests/unit/` and `tests/integration/` via `node --test`.
- `npm run test:a11y` — Runs `tests/accessibility/*.spec.mjs`.
- `npm run test:e2e` — Runs `tests/e2e/*.spec.mjs`.
- `npm run package:check` — Verifies every entry in `package.json` `exports` resolves on disk.
- `npm run check` — Runs `build`, `validate`, `audit`, and `test` sequentially.
