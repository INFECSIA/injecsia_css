# Tasks & Backlog

## Completed (v1.3.7 Architecture Refactor)

- [x] Flatten repository to root (`/`) and remove duplicate root `LICENSE` / nested folder
- [x] Modularize `src/` into `foundations`, `elements`, `attributes`, `states`, `layout`, `components`, `animations`, `utilities`, `themes`, `accessibility`, `responsive`, `print`, `entries`
- [x] Modularize `generators/` and `build/` pipelines with single metadata config (`build/config/build.config.mjs`)
- [x] Organize `scripts/` (`audit`, `validate`, `clean`, `package-check`, `release`, `dev-server`)
- [x] Organize `tests/` into `unit`, `integration`, `accessibility`, `e2e`, `visual`, `fixtures`
- [x] Create `examples/` gallery and `.github/` workflows & templates
- [x] Link `package.json` and templates to `https://github.com/INFECSIA/injecsia_css`

## Upcoming (v2.0)

- [ ] View Transitions API helpers
- [ ] CSS Anchor Positioning helpers
- [ ] Subgrid utilities
- [ ] Playwright + axe-core visual regression baseline images (see [`KNOWN_ISSUES.md`](KNOWN_ISSUES.md))

## Related Governance Documents

- [`AGENTS.md`](AGENTS.md) · [`ARCHITECTURE.md`](ARCHITECTURE.md) · [`PROJECT_RULES.md`](PROJECT_RULES.md) · [`DECISIONS.md`](DECISIONS.md) · [`KNOWN_ISSUES.md`](KNOWN_ISSUES.md)
