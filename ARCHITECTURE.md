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

1. `src/foundations/*` establishes reset, 199 design tokens, and base element typography.
2. `src/elements/`, `src/attributes/`, and `src/states/` style semantic HTML and ARIA/native states without classes.
3. `src/layout/` and `src/components/` provide opt-in `.inj-*` layout primitives and components.
4. `src/animations/` defines 107 `@keyframes` plus transition/control helpers and reduced-motion rules.
5. `src/utilities/`, `src/accessibility/`, `src/print/`, and `src/responsive/` provide static utilities, accessibility protections, print rules, and container/orientation media helpers.
6. `src/themes/` remaps semantic tokens for `light`, `dark`, `auto`, `hc`, and `sepia`.
7. `generators/` emits spacing, gap, display/flex/grid, sizing, order, responsive breakpoint variants (`sm`–`2xl`), and `.inj-anim-*` classes.
8. `build/` assembles (`build/config/entries.config.mjs`), minifies, compresses, audits budgets (`build/config/build.config.mjs`), and outputs `dist/`.

## Related Governance Documents

- [`AGENTS.md`](AGENTS.md) — Agent workflow and mandatory checks
- [`PROJECT_RULES.md`](PROJECT_RULES.md) — Invariants and size budgets
- [`DECISIONS.md`](DECISIONS.md) — Design rationale behind this architecture
- [`TASKS.md`](TASKS.md) — Backlog and next milestones
- [`KNOWN_ISSUES.md`](KNOWN_ISSUES.md) — Known constraints and fallbacks
