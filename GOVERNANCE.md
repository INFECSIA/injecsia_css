# Governance

## Maintainers

!NJECS!A is maintained by **INFECSIA** (`!NFECS!A`).

## Decision Making

- Architectural and API changes (new layers, breaking token renames, or bundle
  budget updates) are documented in `DECISIONS.md` and `ARCHITECTURE.md`.
- Every change must preserve:
  1. Zero runtime dependencies
  2. Strict `@layer` cascade order
  3. Published gzip size budgets (`core <= 15 KB`, `core + utilities <= 30 KB`, `full <= 50 KB`)
  4. Accessibility and RTL guarantees
