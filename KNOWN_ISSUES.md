# Known Issues & Constraints

1. **Scroll-Driven Animations Browser Coverage:** `animation-timeline: scroll()` and `view()` are supported primarily in Chromium 115+. Non-supporting browsers gracefully disable scroll animations via `@supports not (animation-timeline: view())` without layout breakage.
2. **Native `popover` & `:user-invalid`:** Wrapped with progressive enhancement / `@supports` fallbacks; explicit `aria-invalid="true"` rules apply universally across all supported browsers.
3. **Browser Test Harness Execution:** `tests/e2e/`, `tests/accessibility/`, `tests/performance/`, and `tests/visual/` execute real Chromium rendering checks via Node's built-in CDP/WebSocket helper against local `chrome-headless-shell` / Chromium (configurable via `CHROME_PATH`). Environments without any Chromium binary will surface an explicit launch error unless Chromium is installed.
4. **Static-Only Tooltip Limitation:** `[data-tooltip]` renders purely via CSS `::after` on hover/focus-visible; rich interactive popovers should use native `[popover]` + `popovertarget`.
5. **Tabs Roving Focus:** CSS styles `.inj-tabs` visual state (`aria-selected="true"`, `[hidden]`), while keyboard arrow/Home/End state updates require consumer JS (see [`docs/COMPONENTS.md`](docs/COMPONENTS.md)).

## Related Governance Documents

- [`AGENTS.md`](AGENTS.md) · [`ARCHITECTURE.md`](ARCHITECTURE.md) · [`PROJECT_RULES.md`](PROJECT_RULES.md) · [`docs/COMPONENTS.md`](docs/COMPONENTS.md) · [`TASKS.md`](TASKS.md) · [`DECISIONS.md`](DECISIONS.md)
