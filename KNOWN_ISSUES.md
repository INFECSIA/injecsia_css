# Known Issues & Constraints

1. **Scroll-Driven Animations Browser Coverage:** `animation-timeline: scroll()` and `view()` are supported primarily in Chromium 115+. Non-supporting browsers gracefully fall back to static rendering without layout breakage.
2. **Native `popover` & `:user-invalid`:** Wrapped with progressive enhancement / `@supports` fallbacks for older browsers.
3. **Zero-Dependency CI Matrix:** `tests/e2e/`, `tests/accessibility/`, and `tests/visual/` currently run structural Node assertions with zero third-party packages; full visual pixel-diffing requires installing Playwright in a dedicated browser job.
