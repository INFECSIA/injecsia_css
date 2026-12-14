# !NJECS!A

**Müəllif:** !NFECS!A · **Versiya:** 1.3.7 "Delta" · **Build:** 3117 · **Lisenziya:** MIT

**Universal, classless-first CSS framework.** Semantik HTML yazın — gözəl görünsün.
Atribut əlavə edin — state işləsin. Yalnız lazım olanda utility və ya token istifadə edin.

- **Sıfır asılılıq** — build üçün `node_modules` lazım deyil.
- **Sıfır konfiqurasiya** — bir `<link>` və ya `import`.
- **11 cascade layer** — öz CSS-iniz həmişə framework-ü üstələyir.
- **107 animasiya** — entrance, exit, attention, loading, emphasis, scroll.
- **199 design token** — OKLCH rənglər, fluid tipografiya, 8px spacing.
- **5 tema** — işıqlı, qaranlıq, yüksək kontrast, sepiya, avtomatik.
- **RTL + print + a11y** — logical properties, `prefers-reduced-motion`,
  `prefers-contrast`, `forced-colors`, 44×44px hədəflər.
- **Framework-agnostic** — React, Vue, Svelte, Solid, Astro, vanilla.

```html
<link rel="stylesheet" href="dist/injecsia.min.css" />

<h1>Salam, dünya</h1>
<p>Bu səhifədə bir dənə də class yoxdur.</p>
<button>Yadda saxla</button>
```

---

## Mündəricat

- [Sürətli başlanğıc](#sürətli-başlanğıc)
- [Arxitektura](#arxitektura)
- [Token sistemi](#token-sistemi)
- [Atribut = state](#atribut--state)
- [Formalar](#formalar)
- [Komponentlər](#komponentlər)
- [Utility-lər](#utility-lər)
- [Animasiyalar](#animasiyalar)
- [Temalar](#temalar)
- [RTL və çap](#rtl-və-çap)
- [Accessibility](#accessibility)
- [Brauzer dəstəyi](#brauzer-dəstəyi)
- [Build və test](#build-və-test)
- [Ölçülər](#ölçülər)
- [Sənəd](#sənəd)
- [Layihə quruluşu](#layihə-quruluşu)
- [Dizayn qərarları](#dizayn-qərarları)
- [Yol xəritəsi](#yol-xəritəsi)

---

## Sürətli başlanğıc

### npm

```bash
npm install injecsia
```

> **Nəşr qeydi:** paket hələ npm registry-də deyil. Bu repoda `dist/` hazırdır;
> nəşrdən sonra yuxarıdaki əmr və CDN linki işləyəcək.

```js
import "injecsia"; // dist/injecsia.css
```

### CDN

```html
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/injecsia/dist/injecsia.min.css"
/>
```

### Yalnız bir hissə

```js
import "injecsia/tokens.css";      // dizayn token-ləri
import "injecsia/reset.css";       // brauzer default-ları
import "injecsia/core.css";        // elementlər (utility olmadan)
import "injecsia/components.css";  // opsional komponentlər
import "injecsia/utilities.css";   // utility + responsive
import "injecsia/animations.css";  // keyframe + motion
import "injecsia/layers.css";      // tam build, açıq layer adları ilə
```

### Minimal HTML

```html
<!doctype html>
<html lang="az">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="stylesheet" href="dist/injecsia.css" />
  </head>
  <body>
    <main class="inj-container inj-prose">
      <h1>Səhifə başlığı</h1>
      <p>Mətn avtomatik olaraq oxunaqlı ölçü və ritm alır.</p>
      <button>Davam et</button>
    </main>
  </body>
</html>
```

`inj-container` və `inj-prose` opsionaldır — onlar olmadan da hər şey işləyir,
sadəcə məzmun tam enə yayılar.

---

## Arxitektura

Bütün qaydalar `@layer` içindədir. Layer sıralaması (`src/index.css`):

```css
@layer injecsia.reset, injecsia.tokens, injecsia.base, injecsia.elements,
       injecsia.attributes, injecsia.states, injecsia.layout, injecsia.components,
       injecsia.animations, injecsia.utilities, injecsia.themes;
```

| # | Layer | Nə edir |
|---|-------|---------|
| 1 | `reset` | box-sizing, margin sıfırlama, media default-ları |
| 2 | `tokens` | rəng, tipografiya, spacing, radius, kölgə, motion |
| 3 | `base` | başlıqlar, paraqraf, link, siyahı, kod, cədvəl |
| 4 | `elements` | forma elementləri, button, dialog, details, media |
| 5 | `attributes` | `disabled`, `aria-*`, `popover`, `contenteditable` |
| 6 | `states` | `:focus-visible`, `:target`, `:has()`, validasiya |
| 7 | `layout` | container, stack, cluster, sidebar, switcher, cover |
| 8 | `components` | btn, card, alert, badge, tabs, modal, tooltip |
| 9 | `animations` | 107 keyframe + motion utility |
| 10 | `utilities` | spacing, flex, grid, rəng, responsive, print |
| 11 | `themes` | yalnız token remap (komponent yox) |

**Qayda:** sonrakı layer əvvəlkini üstələyir. Layer xaricində yazdığınız
CSS isə bütün layer-lərdən güclüdür — framework sizinlə yarışmır.

---

## Token sistemi

Bütün dəyərlər `--inj-` prefiksli custom property-lərdir.

```css
:root {
  --inj-color-primary: #4f46e5;
  --inj-font-sans: system-ui, -apple-system, "Segoe UI", sans-serif;
  --inj-fs-base: clamp(1rem, 0.97rem + 0.15vw, 1.0625rem);
  --inj-space-4: 1rem;
  --inj-radius-md: 0.5rem;
  --inj-shadow-md: 0 4px 6px -1px rgb(15 23 42 / 0.1);
  --inj-dur-base: 250ms;
  --inj-ease-out: cubic-bezier(0, 0, 0.2, 1);
  --inj-z-modal: 1050;
  --inj-container-width: 80rem;
}
```

| Qrup | Nümunələr |
|------|-----------|
| Rəng | `--inj-color-primary`, `-success`, `-warning`, `-danger`, `-info`, `-bg`, `-bg-subtle`, `-fg`, `-fg-muted`, `-border`, `-*-soft`, `-on-*` |
| Tipografiya | `--inj-font-sans/serif/mono`, `--inj-fs-xs…6xl`, `--inj-fw-thin…black`, `--inj-lh-*`, `--inj-ls-*` |
| Spacing | `--inj-space-0…96`, `--inj-space-px`, `--inj-space-0_5`, `1_5`, `2_5` |
| Radius | `--inj-radius-none/xs/sm/md/lg/xl/2xl/full` |
| Kölgə | `--inj-shadow-xs…2xl`, `-inner`, `-none` |
| Z-index | `--inj-z-base/raised/dropdown/sticky/banner/overlay/modal/popover/tooltip/toast` |
| Motion | `--inj-dur-instant/fast/base/slow/slower`, `--inj-ease-*`, `--inj-delay-*` |
| Layout | `--inj-container-sm…2xl`, `--inj-container-pad`, `--inj-body-padding`, `--inj-measure`, `--inj-target-size` |

Rənglər əvvəlcə HEX kimi verilir, sonra `@supports (color: oklch(…))` ilə
perceptual olaraq bərabər OKLCH palitrasına keçir.

### Brend override

```css
:root {
  --inj-color-primary: #ff006e;
  --inj-color-primary-hover: #d9005d;
  --inj-color-on-primary: #ffffff;
  --inj-font-sans: "Inter", system-ui, sans-serif;
  --inj-radius-md: 12px;
}
```

Komponentlərə toxunmaq lazım deyil.

> **Full-bleed layout:** `<body>` default olaraq
> `--inj-body-padding` (1–2rem) alır. Tam enli layout üçün
> `:root { --inj-body-padding: 0; }` və ya `<body class="inj-p-0">` istifadə edin.

---

## Atribut = state

State class ilə deyil, HTML atributu ilə idarə olunur. JavaScript yalnız
atributu dəyişir.

| Atribut | Vizual nəticə |
|---------|----------------|
| `disabled` | solğun, `not-allowed`, kölgəsiz |
| `readonly` | `bg-subtle` fon |
| `required` / `aria-required` | label-də ulduz |
| `aria-invalid="true"` | qırmızı sərhəd + `aria-errormessage` rəngi |
| `aria-busy="true"` | progress cursor; düymədə spinner |
| `aria-disabled="true"` | solğun, fokusda qalır |
| `aria-current` | aktiv link vurğusu |
| `aria-selected="true"` | seçilmiş tab / element |
| `aria-pressed="true"` | toggle düymədə daxili kontur |
| `aria-sort` | cədvəl başlığında ▲/▼ |
| `hidden` | `display: none` |
| `inert` | fokus və klik söndürülür |
| `open` (`details`, `dialog`) | açıq vəziyyət stilləri |
| `popover` + `popovertarget` | native qat + backdrop |
| `contenteditable` | redaktə çərçivəsi, placeholder |
| `draggable="true"` | grab / grabbing cursor |
| `dir="rtl"` | bütün layout güzgülənir |

```html
<button aria-busy="true">Yüklənir…</button>

<input type="email" aria-invalid="true" aria-errormessage="email-error" />
<span id="email-error" class="inj-field-error">Düzgün e-poçt daxil edin.</span>

<button popovertarget="menu">Menyu</button>
<div id="menu" popover>…</div>
```

---

## Formalar

```html
<form>
  <div class="inj-field">
    <label for="email">E-poçt</label>
    <input id="email" type="email" required />
    <span class="inj-field-hint">İş e-poçtunuz.</span>
    <span class="inj-field-error">Düzgün format daxil edin.</span>
  </div>

  <fieldset>
    <legend>Əlaqə üsulu</legend>
    <label><input type="radio" name="contact" checked /> E-poçt</label>
    <label><input type="radio" name="contact" /> Telefon</label>
  </fieldset>

  <button type="submit">Göndər</button>
</form>
```

- `input` (22 tip), `select`, `textarea`, `checkbox`, `radio`, `range`, `file`,
  `color`, `date/time`, `datalist`, `output`, `progress`, `meter` — hamısı stillidir.
- Minimum hədəf ölçüsü `--inj-target-size` = **44px**.
- Xəta yalnız rənglə deyil, mətnlə də bildirilir.
- `label:has(:required)` avtomatik ulduz göstərir.

---

## Komponentlər

Komponentlər opsionaldır və yalnız `inj-` prefiksi ilə gəlir.

```html
<button data-variant="secondary" data-size="sm">İkinci dərəcəli</button>
<button data-variant="danger">Sil</button>
<button data-size="icon" aria-label="Bağla">✕</button>

<div class="inj-alert" data-variant="success">
  <p class="inj-alert-title">Uğurlu</p>
  <p class="inj-alert-text">Dəyişikliklər yadda saxlanıldı.</p>
</div>

<article class="inj-card">
  <div class="inj-card-body">
    <h3 class="inj-card-title">Kart başlığı</h3>
    <p class="inj-card-text">Kart mətni.</p>
  </div>
</article>
```

Mövcud komponentlər: `.inj-btn`, `.inj-card`, `.inj-alert`, `.inj-badge`, `.inj-avatar`,
`.inj-breadcrumb`, `.inj-pagination`, `.inj-tabs`, `.inj-accordion`, `.inj-modal`,
`.inj-tooltip` (`[data-tooltip]`), `.inj-field`, `.inj-nav`, `.inj-skeleton`.

---

## Utility-lər

Utility formatı: `inj-<xüsusiyyət>-<dəyər>`, responsive:
`inj-<breakpoint>-<xüsusiyyət>-<dəyər>`.

```html
<div class="inj-grid inj-grid-cols-1 inj-md-grid-cols-2 inj-lg-grid-cols-4 inj-gap-4">
  <div class="inj-p-4 inj-bg-subtle inj-rounded-md">…</div>
</div>

<p class="inj-text-lg inj-font-semibold inj-text-primary inj-mb-4">…</p>
```

| Qrup | Nümunələr |
|------|-----------|
| Spacing | `inj-m-4`, `inj-mx-auto`, `inj-ms-2`, `inj-p-6`, `inj-gap-3` |
| Display | `inj-block`, `inj-flex`, `inj-grid`, `inj-hidden` |
| Flex | `inj-flex-col`, `inj-items-center`, `inj-justify-between`, `inj-flex-1` |
| Grid | `inj-grid-cols-1…12`, `inj-col-span-2`, `inj-grid-auto` |
| Ölçü | `inj-w-full`, `inj-w-50`, `inj-h-screen`, `inj-aspect-video` |
| Tipografiya | `inj-text-xs…6xl`, `inj-font-bold`, `inj-leading-tight`, `inj-truncate` |
| Rəng | `inj-text-primary`, `inj-bg-danger-soft`, `inj-border-strong` |
| Effekt | `inj-shadow-md`, `inj-rounded-lg`, `inj-opacity-50`, `inj-backdrop-blur` |
| Layout | `inj-container`, `inj-stack`, `inj-cluster`, `inj-sidebar`, `inj-switcher`, `inj-cover` |
| A11y | `inj-sr-only`, `inj-skip-link`, `inj-not-sr-only` |

Breakpoint-lər: `sm` 640px, `md` 768px, `lg` 1024px, `xl` 1280px,
`2xl` 1536px. Bütün media query-lər mobile-first-dir.

Responsive spacing yalnız curated alt çoxluq üçün generasiya olunur:
`0, 1, 2, 3, 4, 6, 8, 12, 16`. Tam şkala (`0…96`) bütün ölçülərdə, responsive
isə bu doqquz dəyərdə mövcuddur. Bu, tam build-i yığcam saxlayır.

---

## Animasiyalar

107 keyframe, hər biri üçün bir helper class:

```html
<div class="inj-anim-fade-in-up inj-dur-slow inj-delay-100">…</div>
<div class="inj-anim-pulse inj-anim-infinite">…</div>
```

| Qrup | Say | Nümunələr |
|------|-----|-----------|
| Entrance | 30 | `fade-in`, `fade-in-up`, `slide-in-left`, `zoom-in`, `flip-in-x`, `bounce-in`, `light-speed-in` |
| Exit | 26 | `fade-out`, `slide-out-up`, `zoom-out`, `flip-out-y`, `collapse-x`, `spiral-out` |
| Attention | 19 | `shake-x`, `wobble`, `jello`, `heartbeat`, `tada`, `swing`, `pop` |
| Loading | 14 | `spin`, `ping`, `pulse-dot`, `wave`, `bars`, `ripple`, `shimmer`, `orbit` |
| Emphasis | 15 | `highlight`, `underline-grow`, `ring-pulse`, `tilt`, `float`, `text-glow` |
| Scroll | 3 | `inj-scroll-fade`, `inj-scroll-parallax`, `inj-scroll-progress` |

Kontrol class-ları:

```html
<div class="inj-anim-fade-in inj-dur-slower inj-delay-300 inj-ease-bounce inj-anim-infinite">
  …
</div>
```

`--inj-anim-duration`, `--inj-anim-delay`, `--inj-anim-easing`, `--inj-anim-count`,
`--inj-anim-direction`, `--inj-anim-fill` custom property-ləri ilə də idarə olunur.

> `prefers-reduced-motion: reduce` aktiv olduqda bütün `.inj-anim-*` və
> `.inj-scroll-*` animasiyaları söndürülür.

---

## Temalar

```html
<html data-theme="dark">
  <!-- light | dark | hc | sepia | atributsuz = OS teması -->
</html>
```

| Tema | `data-theme` | Xüsusiyyət |
|------|--------------|------------|
| İşıqlı | `light` (default) | ağ fon, indigo brend |
| Qaranlıq | `dark` | tünd fon, açıq brend rəngləri |
| Yüksək kontrast | `hc` | qara fon, sarı primary, ağ sərhədlər |
| Sepiya | `sepia` | isti oxuma fonu |
| Avtomatik | atribut yoxdur | `prefers-color-scheme` izləyir |

Əlavə olaraq `prefers-contrast: more`, `forced-colors: active` və
`prefers-reduced-transparency: reduce` dəstəklənir.

---

## RTL və çap

Bütün layout məntiqi xassələr üzərində qurulub:

```css
margin-inline-start: var(--inj-space-4);
padding-inline: var(--inj-space-6);
border-inline-start: 3px solid var(--inj-color-primary);
```

```html
<html lang="ar" dir="rtl">
```

İstiqamətli animasiyalar (`fade-in-left`, `slide-in-right` və s.) RTL-də
avtomatik güzgülənir.

Çap rejimində:

- `nav`, `aside`, `video`, `audio`, `iframe` gizlədilir;
- xarici link-lərin URL-i mətn kimi göstərilir;
- cədvəl başlıqları hər səhifədə təkrarlanır;
- `figure`, `pre`, `blockquote`, `table` səhifə arasında bölünmür;
- `.inj-no-print`, `.inj-print-only`, `.inj-print-break-before/after` helper-ləri var.

---

## Accessibility

- WCAG 2.2 AA hədəfi: mətn kontrastı ≥ 4.5:1, böyük mətn/UI ≥ 3:1.
- `:focus-visible` halqası həmişə görünür; `:focus` ilə qarışdırılmır.
- Minimum hədəf ölçüsü **44×44px**.
- `prefers-reduced-motion`, `prefers-contrast`, `forced-colors`,
  `forced-color-adjust` dəstəyi.
- `.inj-sr-only`, `.inj-skip-link`, `aria-*` state-lərinin vizual əksi.
- Xəta state-i rəng + mətn + kontur ilə bildirilir.
- Klaviatura ilə tam naviqasiya (tab, Esc, ox düymələri native davranış).

---

## Brauzer dəstəyi

| Brauzer | Minimum |
|---------|---------|
| Chrome / Edge | 105 |
| Firefox | 121 |
| Safari | 15.4 |

Progressive xüsusiyyətlər:

| Xüsusiyyət | Chrome / Edge | Firefox | Safari | Fallback |
|------------|---------------|---------|--------|----------|
| Native `popover` | 114 | 125 | 17 | dəstəklənmirsə panel gizlədilir |
| `:user-invalid` | 119 | 88 | 16.5 | `aria-invalid` stilləri |
| Scroll-driven animations | 115 | — | — | animasiya söndürülür |
| `oklch()` | 111 | 113 | 15.4 | HEX dəyərləri |
| `color-mix()` | yalnız demo CSS-də | — | — | düz rəng fallback |

`@supports` yoxlamaları sayəsində köhnə mühitlər sınıq görünüş yox,
sadələşdirilmiş görünüş alır.

---

## Build və test

```bash
npm run build         # dist/ + quality-report.json + docs/assets/animations.generated.js
npm run dev           # http://127.0.0.1:3000/docs/ (avtomatik build yoxlaması ilə)
npm test              # unit + integration + security testləri
npm run test:a11y     # Chromium WCAG 2.2 AA kontrast, klaviatura, DOM audit
npm run test:e2e      # Chromium interaktiv komponent, responsive & RTL E2E
npm run test:visual   # Chromium PNG pixel-diff vizual reqressiya
npm run test:perf     # build və brauzer performans büdcələri
npm run audit         # ölçü büdcələri, SHA-256, CSS AST & metadata yoxlamaları
npm run validate      # CSS AST struktur, @import və JSON config yoxlamaları
npm run package:check # package.json export & README import yoxlaması
npm run check         # build + validate + audit + test + perf
```

Build **sıfır asılılıqla** işləyir: `build/` CSS modullarını birləşdirir,
AST keyfiyyət yoxlaması aparır və minify edir, `generators/` isə
spacing/responsive/animasiya utility-lərini generasiya edir. `npm install` lazım deyil.

---

## Ölçülər

| Fayl | Raw | Gzip | Büdcə |
|------|-----|------|-------|
| `injecsia.core.css` | 60.6 KB | **8.2 KB** | ≤ 15 KB |
| `injecsia.utilities.css` | 146.2 KB | **17.9 KB** | — |
| `injecsia.animations.css` | 61.1 KB | **6.3 KB** | — |
| `injecsia.components.css` | 33.2 KB | **4.7 KB** | — |
| `injecsia.tokens.css` | 12.1 KB | **2.3 KB** | — |
| `injecsia.reset.css` | 2.9 KB | **0.8 KB** | — |
| `injecsia.css` (tam) | 269.9 KB | **29.5 KB** | — |
| `injecsia.min.css` (tam) | 220.3 KB | **29.5 KB** | ≤ 50 KB |
| core + utilities | — | **25.6 KB** | ≤ 30 KB |

- **107** keyframe
- **2 989** utility/komponent class
- **11** cascade layer
- **0** runtime asılılıq

---

## Sənəd

```bash
npm run dev
# → http://127.0.0.1:3000/docs/
```

| Səhifə | Məzmun |
|--------|--------|
| [`docs/index.html`](docs/index.html) | ümumi baxış, tipografiya, forma, komponentlər |
| [`docs/elements.html`](docs/elements.html) | bütün HTML elementləri canlı |
| [`docs/attributes.html`](docs/attributes.html) | atribut/state matrisi |
| [`docs/animations.html`](docs/animations.html) | 104 animasiya qalereyası + axtarış |
| [`docs/utilities.html`](docs/utilities.html) | utility referansı |
| [`docs/themes.html`](docs/themes.html) | temalar, token kataloqu, layer-lər |
| [`docs/COMPONENTS.md`](docs/COMPONENTS.md) | 13 komponentin CSS vs HTML vs JS kontraktları |
| [`examples/`](examples/README.md) | 7 praktik HTML nümunəsi |

---

## Layihə quruluşu

```
injecsia/
├── .github/              # workflows, issue/PR/discussion şablonları
├── src/
│   ├── entries/          # full, core, reset, tokens, utilities, animations, components, layers
│   ├── foundations/      # tokens, reset, base
│   ├── elements/         # semantik HTML elementləri
│   ├── attributes/       # disabled, aria-*, popover, RTL
│   ├── states/           # focus, checked, invalid, structural
│   ├── layout/           # container, flexbox, grid, aspect-ratio
│   ├── components/       # button, card, alert, badge, tabs, modal, tooltip və s.
│   ├── animations/       # 107 keyframe, transitions, controls, reduced-motion
│   ├── utilities/        # statik utility modulları
│   ├── themes/           # light, dark, auto, hc, sepia
│   ├── accessibility/    # screen-reader, forced-colors, focus/motion fasadları
│   ├── responsive/       # breakpoints, container-queries, orientation
│   ├── print/            # çap media qaydaları
│   └── index.css         # native CSS giriş nöqtəsi
├── generators/           # token şkalaları, spacing/layout/sizing/responsive/animation generatorları
├── build/                # config, bundlers, tasks, build runner
├── scripts/              # audit, validate, clean, package-check, release, dev-server
├── dist/                 # hazır CSS paketləri və stats.json
├── docs/                 # 6 səhifəlik canlı sənəd + config
├── examples/             # 7 hazır HTML nümunəsi
└── tests/                # unit, integration, accessibility, e2e, visual, fixtures
```

---

## Dizayn qərarları

1. **SCSS yerinə native CSS.** Müasir CSS (custom properties, `@layer`,
   `clamp()`, `:has()`) preprocessor ehtiyacını aradan qaldırır. Build sıfır
   asılılıqla işləyir; `src/` faylları modulyardır, tam utility dəsti üçün `npm run build` çalışdırın.
2. **Utility-lər generasiya olunur.** 3 000-ə yaxın class-ı əl ilə yazmaq əvəzinə
   `generators/` token şkalasından yaradır. Nəticə deterministikdir.
3. **Class prefiksi `inj-`.** Mövcud CSS ilə konflikt riskini azaldır.
   Responsive format `inj-md-flex`-dir.
4. **Tema layer-i yalnız tokenləri dəyişir.** Komponentlər təkrar yazılmır;
   `data-theme="dark"` sadəcə semantik dəyişənləri remap edir.
5. **`core` subset.** `injecsia.core.css` reset + tokens + elementlər + state-ləri
   ehtiva edir; utility istəməyən layihələr üçün ~8 KB gzip.

---

## Yol xəritəsi

Təfərrüatlar üçün [`ROADMAP.md`](ROADMAP.md) və [`ARCHITECTURE.md`](ARCHITECTURE.md) fayllarına baxın.

---

## Töhfə

[`CONTRIBUTING.md`](CONTRIBUTING.md) faylına baxın. Xülasə: `npm run check`
keçməlidir, yeni class/token sənədləşdirilməlidir, RTL və klaviatura
yoxlanmalıdır.

## Lisenziya

[MIT](LICENSE) © 2026 !NFECS!A

---

> **"Ən yaxşı CSS, heç CSS yazmadığın CSS-dir."**
>
> HTML yaz → gözəl görünsün. Atribut əlavə et → state işləsin.
> Utility əlavə et → incə düzəliş et. Token override et → brendinə uyğunlaşdır.
