# Known Issues & Constraints

1. **Scroll-Driven Animations Browser Coverage:** `animation-timeline: scroll()` and `view()` are supported primarily in Chromium 115+. Non-supporting browsers gracefully fall back to static rendering without layout breakage.
2. **Native `popover` & `:user-invalid`:** Wrapped with progressive enhancement / `@supports` fallbacks for older browsers.
3. **Zero-Dependency CI Matrix:** `tests/e2e/`, `tests/accessibility/`, and `tests/visual/` currently run structural Node assertions with zero third-party packages; full pixel-diffing screenshots require installing Playwright in a dedicated browser job (tracked in [`TASKS.md`](TASKS.md)).
4. **Build Output Raw Size Offset vs. Legacy Single-File Sources:** Modular leaf files keep independent `@layer injecsia.* { ... }` wrappers (~+0.2 KB gzip in `injecsia.css`, still 29.5 KB vs 50 KB budget; see ADR-002 in [`DECISIONS.md`](DECISIONS.md)).

## Related Governance Documents

- [`AGENTS.md`](AGENTS.md) · [`ARCHITECTURE.md`](ARCHITECTURE.md) · [`PROJECT_RULES.md`](PROJECT_RULES.md) · [`TASKS.md`](TASKS.md) · [`DECISIONS.md`](DECISIONS.md)
