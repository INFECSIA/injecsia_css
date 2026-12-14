# Testlər

!NJECS!A-də testlər modulyar qovluq quruluşu üzrə təşkil olunub.

## 1. Avtomatik Testlər (sıfır asılılıq)

```bash
npm run check
```

| Suite | Məqsəd |
|-------|--------|
| `tests/unit/` | Design token-lər, generatorlar, utility-lər, bundle bütövlüyü |
| `tests/integration/` | `@layer` ardıcıllığı, `@import` həlli, temalar, responsive/RTL/çap, docs |
| `tests/accessibility/` | `:focus-visible`, kontrast, motion safety, landmark strukturu |
| `tests/e2e/` | Komponent, layout və tema kontraktları |
| `tests/visual/` | Vizual baseline və screenshot qovluğu yoxlaması |
| `tests/fixtures/` | HTML və CSS override test nümunələri |

Ayrı-ayrı işlətmək üçün:

```bash
npm run test:unit
npm run test:integration
npm run test:a11y
npm run test:e2e
```

## 2. Brauzer matrisi (CI üçün opsional)

Playwright + axe-core ilə brauzer matrisi CI iş axınlarında (`.github/workflows/browser-tests.yml` və `accessibility.yml`) konfiqurasiya olunub.
