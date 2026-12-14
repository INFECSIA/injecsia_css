# Architecture

## Overview

!NJECS!A separates authored CSS foundations, components, themes, and accessibility layers (`src/`) from combinatorial utility generation (`generators/`) and deterministic bundling (`build/`).

## Cascade Layer Order

```css
@layer injecsia.reset,
       injecsia.tokens,
       injecsia.base,
       injecsia.elements,
       injecsia.attributes,
       injecsia.states,
       injecsia.layout,
       injecsia.components,
       injecsia.animations,
       injecsia.utilities,
       injecsia.themes;
```

## Module Dependency Flow

1. `src/foundations/*` establishes zero-specificity `:where()` reset rules, 199 design tokens, and base element typography.
2. `src/elements/`, `src/attributes/`, and `src/states/` style semantic HTML and ARIA/native states without classes.
3. `src/layout/` and `src/components/` provide opt-in `.inj-*` layout primitives and 13 documented components (see [`docs/COMPONENTS.md`](docs/COMPONENTS.md)).
4. `src/animations/` defines 107 `@keyframes` plus transition/control helpers and `prefers-reduced-motion` safeguards.
5. `src/utilities/`, `src/accessibility/`, `src/print/`, and `src/responsive/` provide static utilities, accessibility protections, print rules, and container/orientation media helpers.
6. `src/themes/` remaps semantic tokens for `light`, `dark`, `auto`, `hc`, and `sepia`.
7. `generators/` emits spacing, gap, display/flex/grid, sizing, order, responsive breakpoint variants (`sm`–`2xl`), and `.inj-anim-*` classes.
8. `build/` reads single-source metadata from `package.json`, assembles bundles (`build/config/entries.config.mjs`), analyzes CSS AST quality (`build/analyzers/css-analyzer.mjs`), computes SHA-256 integrity digests, and writes `dist/`.

## Naming & Token Conventions

- **Custom properties:** `--inj-<domain>-<name>[-variant]` (for example `--inj-color-primary`, `--inj-space-4`, `--inj-radius-md`).
- **Component & utility classes:** `.inj-<component|utility>` and responsive `.inj-<bp>-<utility>` (`sm`, `md`, `lg`, `xl`, `2xl`).
- **Keyframes & animation classes:** `@keyframes inj-<name>` paired with `.inj-anim-<name>`.
- **Component variants:** Driven via semantic `data-variant`, `data-size`, and native/ARIA state attributes rather than bloated modifier class chains.

## Browser Compatibility & Progressive Enhancement Matrix

| Capability | Chrome / Edge | Firefox | Safari (macOS/iOS) | Fallback Behavior |
|---|---|---|---|---|
| Baseline CSS (`@layer`, `:where()`, `clamp()`, logical props) | 105+ | 121+ | 15.4+ | Minimum supported baseline |
| `oklch()` perceptual palette | 111+ | 113+ | 15.4+ | Automatic HEX palette fallback (`@supports`) |
| `:has()` field/label/group states | 105+ | 121+ | 15.4+ | Base control states remain readable |
| Native `[popover]` | 114+ | 125+ | 17.0+ | `@supports` hides unsupported popovers safely |
| `:user-invalid` | 119+ | 88+ | 16.5+ | Explicit `aria-invalid="true"` rules apply everywhere |
| Scroll-driven `animation-timeline` | 115+ | Fallback | Fallback | `@supports not (...)` disables scroll animation cleanly |

## Versioning & Breaking-Change Policy

- Follows **Semantic Versioning** (`MAJOR.MINOR.PATCH`), sourced solely from `package.json`.
- **Non-breaking:** Additive `--inj-*` tokens, additive utilities/animations, visual polish preserving layout contracts, new `@supports` enhancements.
- **Breaking (requires `MAJOR` bump + `CHANGELOG.md` migration note):** Removing or renaming public `.inj-*` classes, removing `--inj-*` tokens, reordering `@layer injecsia.*`, or tightening minimum browser baseline versions.

## Related Governance Documents

- [`AGENTS.md`](AGENTS.md) — Agent workflow and mandatory checks
- [`PROJECT_RULES.md`](PROJECT_RULES.md) — Invariants and size budgets
- [`docs/COMPONENTS.md`](docs/COMPONENTS.md) — Component CSS vs. HTML vs. JS contracts
- [`DECISIONS.md`](DECISIONS.md) — Design rationale behind this architecture
- [`TASKS.md`](TASKS.md) — Backlog and next milestones
- [`KNOWN_ISSUES.md`](KNOWN_ISSUES.md) — Known constraints and fallbacks
