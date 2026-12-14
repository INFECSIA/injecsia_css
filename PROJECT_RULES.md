# Project Rules

1. **Zero Dependencies:** Build, generator, audit, validation, dev-server, and tests use built-in Node.js APIs only.
2. **Cascade Integrity:** Every CSS rule must live inside one of the 11 `@layer injecsia.*` layers defined in [`ARCHITECTURE.md`](ARCHITECTURE.md). Reset rules must use `:where()` so specificity remains 0.
3. **Token-Driven Styling:** Use `--inj-*` custom properties for all colors, spacing, radii, typography, shadows, z-index, and durations.
4. **Logical Properties & RTL:** Prefer `margin-inline`, `padding-block`, `inset-inline-*`, and `border-inline-*`. Directional animations must provide `[dir="rtl"]` mirrors.
5. **Accessibility Guarantees:** Preserve `:focus-visible`, 44×44px (`--inj-target-size`), `prefers-reduced-motion`, `prefers-contrast`, `forced-colors`, and `.inj-sr-only`.
6. **Size Budgets:**
   - `injecsia.core.css` <= 15 KB gzip
   - `core + utilities` <= 30 KB gzip
   - `injecsia.css` (full) <= 50 KB gzip
7. **Single Source of Truth:** Never duplicate the same CSS rule block in two bundled leaf files (see ADR-002 in [`DECISIONS.md`](DECISIONS.md)).

## Related Governance Documents

- [`AGENTS.md`](AGENTS.md) — Agent instructions and verification gates
- [`ARCHITECTURE.md`](ARCHITECTURE.md) — Layer & build module structure
- [`DECISIONS.md`](DECISIONS.md) — Architectural rationale
- [`TASKS.md`](TASKS.md) — Planned milestones
- [`KNOWN_ISSUES.md`](KNOWN_ISSUES.md) — Current caveats
