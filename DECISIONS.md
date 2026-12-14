# Architecture Decision Records (ADRs)

## ADR-001: Native CSS + Cascade Layers Over Preprocessors
- **Decision:** Author directly in modern CSS using `@layer`, custom properties, `:where()`, and `:has()`.
- **Rationale:** Enables zero-dependency native browser imports (`src/index.css`) while keeping build tooling ultra-fast.

## ADR-002: Zero-Duplication Modular Layering
- **Decision:** Every leaf CSS module wraps its rules in its own `@layer injecsia.*`. Facade files in `src/accessibility/` (`focus-visible.css`, `reduced-motion.css`) re-export canonical rules via `@import`, while `build/config/entries.config.mjs` includes each canonical leaf file exactly once.
- **Rationale:** Supports clean standalone imports without duplicating CSS rules in concatenated `dist/` bundles (see [`PROJECT_RULES.md`](PROJECT_RULES.md)).

## ADR-003: Combinatorial Utility Generation
- **Decision:** Generate spacing scales, grid/flex utilities, responsive breakpoint variants (`sm`–`2xl`), and `.inj-anim-*` helpers from `generators/`.
- **Rationale:** Produces deterministic output (2,989 classes) from concise token tables.

## ADR-004: Curated Responsive Spacing Subset
- **Decision:** Limit responsive spacing prefixes (`sm`–`2xl`) to `0, 1, 2, 3, 4, 6, 8, 12, 16`.
- **Rationale:** Keeps the full gzipped bundle (29.5 KB) well below the 50 KB budget in [`PROJECT_RULES.md`](PROJECT_RULES.md).

## ADR-005: Single-Source Metadata & Zero-Dependency Quality Gates
- **Decision:** Source all version/build/codename metadata from `package.json`, validate assembled CSS with `build/analyzers/css-analyzer.mjs` (AST, specificity, token cycles, SHA-256 hashes), and drive Chromium browser E2E/a11y/visual pixel-diff checks via Node 22 built-in CDP WebSocket helpers.
- **Rationale:** Preserves `npm install`-free contributor setup while delivering real browser rendering and WCAG verification guarantees.

## Related Governance Documents

- [`AGENTS.md`](AGENTS.md) · [`ARCHITECTURE.md`](ARCHITECTURE.md) · [`PROJECT_RULES.md`](PROJECT_RULES.md) · [`TASKS.md`](TASKS.md) · [`KNOWN_ISSUES.md`](KNOWN_ISSUES.md)
