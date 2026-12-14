# Tasks & Backlog

## Completed (v1.3.7 Architecture Refactor & Audit Hardening)

- [x] Flatten repository to root (`/`) and remove duplicate root `LICENSE` / nested folder
- [x] Modularize `src/` into `foundations`, `elements`, `attributes`, `states`, `layout`, `components`, `animations`, `utilities`, `themes`, `accessibility`, `responsive`, `print`, `entries`
- [x] Single-source release metadata (`package.json` `injecsia` block -> `build.config.mjs` -> `dist/` & `docs/config/navigation.json`)
- [x] Harden local `scripts/dev-server.mjs`: canonical traversal/symlink guards, `127.0.0.1` safe default bind, HTTP method & security headers, auto-build on `npm run dev`
- [x] Add `build/analyzers/css-analyzer.mjs` (AST balance, duplicate/collision checks, token cycle graph, specificity matrix, SHA-256 digests)
- [x] Add real Headless Chromium CDP test harness (`tests/helpers/chromium-cdp.mjs`, `tests/helpers/png-diff.mjs`) covering keyboard navigation, WCAG 2.2 AA contrast math, DOM a11y audit, responsive overflow (`280px`–`1280px`), RTL, themes, performance, and PNG pixel-diff visual regression
- [x] Document component CSS vs. HTML vs. JS contracts (`docs/COMPONENTS.md`) and browser/semver policies (`ARCHITECTURE.md`)
- [x] Add `prepack` build hook + `npm pack --dry-run` verification test

## Upcoming (v2.0)

- [ ] View Transitions API helpers
- [ ] CSS Anchor Positioning helpers
- [ ] Subgrid utilities
- [ ] Extended high-DPI visual screenshot matrix across all theme combinations

## Related Governance Documents

- [`AGENTS.md`](AGENTS.md) · [`ARCHITECTURE.md`](ARCHITECTURE.md) · [`PROJECT_RULES.md`](PROJECT_RULES.md) · [`DECISIONS.md`](DECISIONS.md) · [`KNOWN_ISSUES.md`](KNOWN_ISSUES.md)
