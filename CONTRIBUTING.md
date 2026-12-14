# Töhfə vermək

!NJECS!A layihəsinə töhfə vermək istədiyiniz üçün təşəkkürlər. Bu layihə kiçik və
asılılıqsızdır — başlamaq üçün `npm install` lazım deyil.

## Tələblər

- Node.js ≥ 18 (tövsiyə: 22)
- Müasir brauzer (Chrome/Edge, Firefox, Safari)

## Quraşdırma

```bash
git clone <repo>
cd injecsia
npm run build           # dist/, quality-report.json və animations.generated.js
npm run dev             # http://127.0.0.1:3000/docs/
npm test                # unit + integration + security testləri
npm run test:a11y       # Chromium WCAG 2.2 kontrast, klaviatura və DOM audit
npm run test:e2e        # Chromium komponent, responsive və tema testləri
npm run test:visual     # Chromium PNG pixel-diff vizual reqressiya
npm run validate        # CSS AST, @import və JSON yoxlamaları
npm run audit           # ölçü büdcələri, SHA-256 və struktur yoxlamaları
npm run check           # build + validate + audit + test + perf
```

Qaydalar, adlandırma konvensiyaları və breaking-change siyasəti üçün
[`ARCHITECTURE.md`](ARCHITECTURE.md) və [`docs/COMPONENTS.md`](docs/COMPONENTS.md)
fayllarına baxın.

## Layihə quruluşu

```
src/foundations/   → tokens, reset, base
src/elements/      → HTML elementlərinin görünüşü
src/attributes/    → atribut-driven state
src/states/        → pseudo-class-lar
src/layout/        → container, stack, grid primitivləri
src/components/    → opsional komponent modulları
src/animations/    → keyframe, transition, motion utility
src/utilities/     → statik utility modulları
src/themes/        → tema token remap-ləri
src/accessibility/ → screen-reader, forced-colors, focus/motion fasadları
src/responsive/    → breakpoint, container query, orientation
src/print/         → çap stilləri
src/entries/       → paket giriş nöqtələri
```

Hər fayl öz `@layer injecsia.*` bloku ilə əhatə olunub. Yeni fayl əlavə edirsinizsə,
`build/config/entries.config.mjs`-dəki `PARTS` massivinə və müvafiq barrel `index.css`-ə də yazın.

## Qaydalar

### CSS

- Yalnız `--inj-` tokenlərindən istifadə edin; hard-coded rəng/ölçü yazmayın.
- Layout üçün məntiqi xassələr (`margin-inline`, `padding-block`,
  `inset-inline-start`) istifadə edin — RTL avtomatik işləsin.
- Spesifikliyi aşağı saxlayın: `:where()` və `:is()`-dən istifadə edin.
- Hər yeni xüsusiyyət üçün `@supports` fallback düşünün.
- Animasiyalar yalnız `transform`, `opacity`, `filter` xassələrini animasiya etsin.
- `!important` yalnız accessibility/reset qaydalarında (məsələn `.inj-sr-only`) olsun.
- Yeni utility əlavə etməzdən əvvəl semantik default kifayət etdiyini yoxlayın.

### Accessibility

- Yeni komponent klaviatura ilə tam işləməlidir.
- Fokus halqası silinməməlidir; `:focus-visible` istifadə edin.
- Rəng təkbaşına məna daşımamalıdır.
- Minimum hədəf ölçüsü 44×44px (`--inj-target-size`).
- `prefers-reduced-motion`, `prefers-contrast` və `forced-colors` yoxlanmalıdır.

### Commit mesajları

```
feat(tokens): əlavə `--inj-color-brand` tokeni
fix(forms): select oxunun RTL mövqeyi
docs(readme): animasiya bölməsi
test(unit): token istinadı yoxlaması
```

## PR yoxlama siyahısı

- [ ] `npm run check` keçir
- [ ] `npm run package:check` keçir
- [ ] `dist/` yenidən build olunub
- [ ] Yeni class/token sənədləşdirilib (`docs/`, `examples/` və ya README)
- [ ] RTL, klaviatura və `prefers-reduced-motion` yoxlanılıb
- [ ] Fayl ölçüsü büdcəsi pozulmayıb (`npm run audit`)

## Lisenziya

Töhfələriniz MIT lisenziyası altında yayımlanır.
