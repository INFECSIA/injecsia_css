# Testlər

!NJECS!A-də testlər modulyar qovluq quruluşu üzrə təşkil olunub.

## 1. Avtomatik Testlər

```bash
npm run check     # build + validate + audit + unit/integration/security + performance
npm run test:all  # tam lint + package:check + bütün 7 test suite (Chromium daxil)
```

| Suite | Məqsəd |
|-------|--------|
| `tests/unit/` | Design token-lər, generatorlar, utility-lər, CSS AST keyfiyyəti, `npm pack`, CDP helper |
| `tests/integration/` | `@layer` ardıcıllığı, `@import` həlli, temalar, responsive/RTL/çap, docs |
| `tests/security/` | Dev-server path/TOCTOU/symlink/MIME/method guard-ları, strict CSP (`script-src 'self'`), `ensureBuild` freshness |
| `tests/accessibility/` | Real Chromium `axe-core` WCAG 2.1/2.2 A/AA auditi, 5 temada alpha-composited kontrast, klaviatura (tab/Esc/RTL) |
| `tests/e2e/` | Real Chromium komponent lifecycle, `:focus-visible`, container queries, responsive overflow (`280px–1280px`), RTL, temalar |
| `tests/performance/` | Multi-run CSS build/minify vaxtı, Gzip/Brotli ölçüləri, Chromium reflow/layout/heap metrikləri |
| `tests/visual/` | Deterministik Chromium PNG screenshot pixel-diff reqressiyası (`tests/helpers/png-diff.mjs`) |
| `tests/fixtures/` | HTML və CSS override test nümunələri |

Ayrı-ayrı işlətmək üçün:

```bash
npm run test:unit
npm run test:integration
npm run test:security
npm run test:a11y
npm run test:e2e
npm run test:perf
npm run test:visual
```

## 2. Brauzer Test İnfrastrukturu

`tests/helpers/chromium-cdp.mjs` Node.js >=22 daxili `WebSocket` API-si ilə lokal Chromium (`chrome-headless-shell` / `CHROME_PATH`) üzərindən real Chrome DevTools Protocol (CDP) sessiyaları başladır. `axe-core` `devDependencies` daxilində quraşdırılır (`npm ci`); runtime və build (`dist/`, `build/`, `generators/`, `scripts/`) sıfır asılılıqlı qalır.
