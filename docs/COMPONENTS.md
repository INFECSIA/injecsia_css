# !NJECS!A Component Contracts & Accessibility Specification

INJECSIA ships **13 UI components** inside `@layer injecsia.components`. Because INJECSIA has **zero runtime JavaScript**, every component clearly separates what CSS handles, what Native HTML handles, and what consumer JavaScript is responsible for when interactive state cannot be expressed natively in HTML.

---

## Responsibility Matrix

| Component | Module | CSS Responsibility | Native HTML Built-In | Consumer JS Required? |
|---|---|---|---|---|
| **Accordion** | `src/components/accordion/` | Border, spacing, summary marker rotation, content reveal | `<details>` & `<summary>` toggle, keyboard `Enter`/`Space`, `open` state | **No** (optional JS only for single-open accordion sync) |
| **Alert** | `src/components/alert/` | Variant borders/surfaces (`info`, `success`, `warning`, `danger`), layout | `role="status"` / `role="alert"` live-region announcement | **Optional** (only for user-initiated dismiss button removal) |
| **Avatar** | `src/components/avatar/` | Circular clipping, sizing tokens, fallback initials centering | `<img>` decoding + `alt` text | **No** |
| **Badge** | `src/components/badge/` | Semantic tone colors (`primary`, `success`, `warning`, `danger`), pill radius | Inline text / `aria-label` context | **No** |
| **Breadcrumb** | `src/components/breadcrumb/` | Separator (`/` or RTL-flipped), current-page styling | `<nav aria-label="Breadcrumb">` + `<ol>` + `aria-current="page"` | **No** |
| **Button** | `src/components/button/` | Variants (`primary`, `secondary`, `outline`, `ghost`, `danger`), sizes, `aria-busy` spinner, `aria-pressed` | Native `<button>`, `disabled`, keyboard activation (`Enter`/`Space`) | **Only** for toggling `aria-busy="true"` or `aria-pressed` on custom stateful toggles |
| **Card** | `src/components/card/` | Surface elevation, subtle border, radius, container padding | `<article>` / `<section>` semantics | **No** |
| **Field** | `src/components/field/` | Label alignment, required asterisk, hint typography, `:has([aria-invalid="true"]) .inj-field-error` reveal | `<label for>`, `required`, `:invalid` / `:user-invalid` | **Optional** (set `aria-invalid="true"` + ensure error target has `aria-live="polite"` or `role="alert"`) |
| **Modal** | `src/components/modal/` | Centered box layout, `--inj-color-overlay` backdrop, padding, focus ring | `<dialog>` native top-layer promotion, `Esc` key dismiss, background `inert` focus trap via `showModal()` | **Minimal** (`dialog.showModal()` / `dialog.close()` trigger handler) |
| **Navigation** | `src/components/navigation/` | Horizontal cluster layout, overflow scroll, `[aria-current="page"]` active state, `.inj-skip-link` | `<nav>` landmark, `<a href>` activation | **No** |
| **Pagination** | `src/components/pagination/` | Page item touch targets (`--inj-target-size`), active highlight, disabled opacity | `<nav aria-label>` + `<a>` / `<button>` links, `aria-current="page"` | **Optional** (SPA client-side routing if not multi-page HTML) |
| **Tabs** | `src/components/tabs/` | `[role="tablist"]` layout, `[role="tab"][aria-selected="true"]` underline indicator, `[hidden]` panel hiding | None (ARIA tabs require explicit roving focus management) | **Yes (Required)** — update `aria-selected`, `tabIndex` (`0` vs `-1`), panel `hidden`, and `ArrowLeft` / `ArrowRight` (reversed in RTL) / `Home` / `End` keys |
| **Tooltip** | `src/components/tooltip/` | Hover and `:focus-visible` floating hint bubble via `[data-tooltip]::after` | Keyboard focus activation | **No** for basic hints (use real text/popover if interactive content is inside) |

---

## Reference Tabs Keyboard Contract

Consumer scripts or framework bindings implementing `.inj-tabs` must enforce:

1. Only the active `[role="tab"]` has `aria-selected="true"` and `tabIndex="0"`; inactive tabs have `aria-selected="false"` and `tabIndex="-1"`.
2. Inactive `[role="tabpanel"]` elements carry the HTML `hidden` attribute.
3. Keyboard handler supports:
   - `ArrowRight` / `ArrowLeft` (flipped automatically when `getComputedStyle(tablist).direction === 'rtl'`)
   - `Home` (focus & select first tab)
   - `End` (focus & select last tab)

See [`docs/assets/demo.js`](assets/demo.js) (`initTabs`) for the canonical 35-line reference implementation.
