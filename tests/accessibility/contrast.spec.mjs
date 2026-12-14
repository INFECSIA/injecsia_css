import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../config/test.config.mjs';
import { launchBrowserSession } from '../helpers/chromium-cdp.mjs';

/** Convert sRGB [0..255] channel array to WCAG 2.2 relative luminance. */
export function relativeLuminance([r, g, b]) {
  const [lr, lg, lb] = [r / 255, g / 255, b / 255].map((c) =>
    c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  );
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

/** Compute exact WCAG 2.2 contrast ratio between two sRGB tuples. */
export function contrastRatio(rgbA, rgbB) {
  const l1 = relativeLuminance(rgbA);
  const l2 = relativeLuminance(rgbB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Parse HEX (#rgb / #rrggbb) into [r, g, b] for static unit sanity checks. */
export function parseHex(hex) {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

test('high-contrast, forced-colors, and kbd contrast protections exist in CSS', async () => {
  const css = await read('dist/injecsia.css');
  assert.ok(css.includes('[data-theme="hc"]'));
  assert.ok(css.includes('prefers-contrast: more'));
  assert.ok(css.includes('forced-colors: active'));
  assert.ok(/kbd\s*\{[^}]*color:\s*var\(--inj-color-fg\)/s.test(css));

  // Verify static fallback palette pair math directly in Node
  assert.ok(contrastRatio(parseHex('#0f172a'), parseHex('#ffffff')) >= 15);
  assert.ok(contrastRatio(parseHex('#ffffff'), parseHex('#000000')) === 21);
});

test('all four themes meet WCAG 2.2 AA contrast ratios in live Chromium computed styles', async () => {
  const browser = await launchBrowserSession();
  try {
    await browser.page.goto('/docs/themes.html');

    const resolvedThemes = await browser.page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      const ctx = canvas.getContext('2d');

      const resolveToken = (token) => {
        const probe = document.createElement('span');
        probe.style.color = `var(${token})`;
        document.body.appendChild(probe);
        const cssColor = getComputedStyle(probe).color;
        probe.remove();

        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = '#000000';
        ctx.fillStyle = cssColor;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
        return [r, g, b];
      };

      const themes = ['light', 'dark', 'hc', 'sepia'];
      const tokens = [
        '--inj-color-bg',
        '--inj-color-bg-subtle',
        '--inj-color-bg-muted',
        '--inj-color-fg',
        '--inj-color-fg-muted',
        '--inj-color-fg-subtle',
        '--inj-color-link',
        '--inj-color-focus',
        '--inj-color-primary',
        '--inj-color-on-primary',
        '--inj-color-secondary',
        '--inj-color-on-secondary',
        '--inj-color-success',
        '--inj-color-on-success',
        '--inj-color-warning',
        '--inj-color-on-warning',
        '--inj-color-danger',
        '--inj-color-on-danger',
        '--inj-color-info',
        '--inj-color-on-info',
        '--inj-color-primary-soft',
        '--inj-color-selection-bg',
        '--inj-color-selection-fg',
      ];

      const out = {};
      for (const theme of themes) {
        document.documentElement.setAttribute('data-theme', theme);
        out[theme] = {};
        for (const t of tokens) {
          out[theme][t] = resolveToken(t);
        }
      }
      return out;
    });

    const normalTextPairs = [
      ['--inj-color-fg', '--inj-color-bg', 4.5],
      ['--inj-color-fg', '--inj-color-bg-subtle', 4.5],
      ['--inj-color-fg', '--inj-color-bg-muted', 4.5],
      ['--inj-color-fg-muted', '--inj-color-bg', 4.5],
      ['--inj-color-fg-subtle', '--inj-color-bg', 4.5],
      ['--inj-color-link', '--inj-color-bg', 4.5],
      ['--inj-color-on-primary', '--inj-color-primary', 4.5],
      ['--inj-color-on-secondary', '--inj-color-secondary', 4.5],
      ['--inj-color-on-success', '--inj-color-success', 4.5],
      ['--inj-color-on-warning', '--inj-color-warning', 4.5],
      ['--inj-color-on-danger', '--inj-color-danger', 4.5],
      ['--inj-color-on-info', '--inj-color-info', 4.5],
      ['--inj-color-fg', '--inj-color-primary-soft', 4.5],
      ['--inj-color-selection-fg', '--inj-color-selection-bg', 4.5],
      ['--inj-color-focus', '--inj-color-bg', 3.0],
    ];

    for (const [theme, map] of Object.entries(resolvedThemes)) {
      for (const [fgTok, bgTok, minRatio] of normalTextPairs) {
        const ratio = contrastRatio(map[fgTok], map[bgTok]);
        assert.ok(
          ratio >= minRatio,
          `Theme "${theme}" ${fgTok} on ${bgTok} contrast ${ratio.toFixed(2)}:1 < ${minRatio}:1`
        );
      }

      // High contrast theme must exceed WCAG AAA (7:1) on primary body & link text
      if (theme === 'hc') {
        assert.ok(contrastRatio(map['--inj-color-fg'], map['--inj-color-bg']) >= 7.0);
        assert.ok(contrastRatio(map['--inj-color-link'], map['--inj-color-bg']) >= 7.0);
      }
    }
  } finally {
    await browser.close();
  }
});
