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

/** Parse HEX (#rgb / #rrggbb) into [r, g, b] for unit math sanity checks. */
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

  assert.ok(contrastRatio(parseHex('#0f172a'), parseHex('#ffffff')) >= 15);
  assert.equal(contrastRatio(parseHex('#ffffff'), parseHex('#000000')), 21);
});

test('rendered UI contrast, alpha blending, focus ring, and placeholders meet WCAG 2.2 AA across all 5 themes (AUD-007)', async () => {
  const browser = await launchBrowserSession();
  try {
    await browser.page.goto('/docs/themes.html');

    const modes = ['light', 'dark', 'hc', 'sepia', 'auto-dark'];
    const summaryByTheme = {};

    for (const mode of modes) {
      if (mode === 'auto-dark') {
        await browser.page.emulateMedia([{ name: 'prefers-color-scheme', value: 'dark' }]);
        await browser.page.evaluate(() => document.documentElement.removeAttribute('data-theme'));
      } else {
        await browser.page.emulateMedia([{ name: 'prefers-color-scheme', value: 'light' }]);
        await browser.page.evaluate((m) => document.documentElement.setAttribute('data-theme', m), mode);
      }

      const checks = await browser.page.evaluate(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        const ctx = canvas.getContext('2d');

        const toRgba = (cssColor) => {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = 'rgba(0, 0, 0, 0)';
          ctx.fillStyle = cssColor;
          ctx.fillRect(0, 0, 1, 1);
          const d = ctx.getImageData(0, 0, 1, 1).data;
          return [d[0], d[1], d[2], d[3] / 255];
        };

        const blendOver = (fg, bg) => {
          const a = fg[3];
          return [
            fg[0] * a + bg[0] * (1 - a),
            fg[1] * a + bg[1] * (1 - a),
            fg[2] * a + bg[2] * (1 - a),
          ];
        };

        const lum = ([r, g, b]) => {
          const [lr, lg, lb] = [r / 255, g / 255, b / 255].map((v) =>
            v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
          );
          return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
        };

        const calcRatio = (rgb1, rgb2) => {
          const l1 = lum(rgb1);
          const l2 = lum(rgb2);
          return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        };

        // Composite actual background colors up the DOM ancestor chain (accounts for opacity & semi-transparent fills)
        const effectiveBg = (el) => {
          const stack = [];
          let cur = el;
          while (cur && cur.nodeType === 1) {
            const st = getComputedStyle(cur);
            const bgRgba = toRgba(st.backgroundColor);
            const opacity = parseFloat(st.opacity || '1');
            bgRgba[3] *= opacity;
            stack.push(bgRgba);
            cur = cur.parentElement;
          }
          let acc = [255, 255, 255];
          for (let i = stack.length - 1; i >= 0; i--) {
            acc = blendOver(stack[i], acc);
          }
          return acc;
        };

        const stage = document.createElement('div');
        stage.innerHTML = `
          <h1 id="c-h1">Heading</h1>
          <p id="c-body">Body text</p>
          <p id="c-muted" class="inj-text-muted">Muted text</p>
          <p id="c-subtle" class="inj-text-subtle">Subtle text</p>
          <a id="c-link" href="#contrast">Link text</a>
          <kbd id="c-kbd">Ctrl</kbd>
          <button id="c-btn-pri" class="inj-btn" data-variant="primary">Primary</button>
          <button id="c-btn-sec" class="inj-btn" data-variant="secondary">Secondary</button>
          <button id="c-btn-suc" class="inj-btn" data-variant="success">Success</button>
          <button id="c-btn-dan" class="inj-btn" data-variant="danger">Danger</button>
          <button id="c-btn-out" class="inj-btn" data-variant="outline">Outline</button>
          <span id="c-badge" class="inj-badge" data-variant="primary">Badge</span>
          <div id="c-alert" class="inj-alert" data-variant="info"><span class="inj-alert-title">Info</span></div>
          <input id="c-input" type="text" value="Value" placeholder="Placeholder" />
          <input id="c-input-dis" type="text" value="Disabled" disabled />
        `;
        document.body.appendChild(stage);

        const measureText = (id) => {
          const el = document.getElementById(id);
          const bg = effectiveBg(el);
          const st = getComputedStyle(el);
          const fgRgba = toRgba(st.color);
          fgRgba[3] *= parseFloat(st.opacity || '1');
          const fg = blendOver(fgRgba, bg);
          return Number(calcRatio(fg, bg).toFixed(2));
        };

        const inp = document.getElementById('c-input');
        const inpBg = effectiveBg(inp);
        const phRgba = toRgba(getComputedStyle(inp, '::placeholder').color);
        const phRatio = Number(calcRatio(blendOver(phRgba, inpBg), inpBg).toFixed(2));

        // Focus ring token contrast against root effective background
        const focusProbe = document.createElement('span');
        focusProbe.style.color = 'var(--inj-color-focus)';
        document.body.appendChild(focusProbe);
        const focusRgb = blendOver(toRgba(getComputedStyle(focusProbe).color), effectiveBg(document.body));
        focusProbe.remove();
        const focusRingRatio = Number(calcRatio(focusRgb, effectiveBg(document.body)).toFixed(2));

        const out = {
          largeHeading: measureText('c-h1'),
          body: measureText('c-body'),
          muted: measureText('c-muted'),
          subtle: measureText('c-subtle'),
          link: measureText('c-link'),
          kbd: measureText('c-kbd'),
          buttonPrimary: measureText('c-btn-pri'),
          buttonSecondary: measureText('c-btn-sec'),
          buttonSuccess: measureText('c-btn-suc'),
          buttonDanger: measureText('c-btn-dan'),
          buttonOutline: measureText('c-btn-out'),
          badgePrimary: measureText('c-badge'),
          alertInfo: measureText('c-alert'),
          inputValue: measureText('c-input'),
          placeholder: phRatio,
          inputDisabled: measureText('c-input-dis'),
          focusRingOnBg: focusRingRatio,
        };

        stage.remove();
        return out;
      });

      summaryByTheme[mode] = checks;

      // WCAG 2.2 AA requirements on real rendered elements:
      assert.ok(checks.largeHeading >= 3.0, `${mode} h1 < 3.0 (${checks.largeHeading})`);
      assert.ok(checks.focusRingOnBg >= 3.0, `${mode} focusRing < 3.0 (${checks.focusRingOnBg})`);

      for (const key of [
        'body',
        'muted',
        'subtle',
        'link',
        'kbd',
        'buttonPrimary',
        'buttonSecondary',
        'buttonSuccess',
        'buttonDanger',
        'buttonOutline',
        'alertInfo',
        'inputValue',
        'placeholder',
      ]) {
        assert.ok(
          checks[key] >= 4.5,
          `Theme "${mode}" rendered element "${key}" contrast ${checks[key]}:1 < 4.5:1 WCAG AA`
        );
      }

      if (mode === 'hc') {
        assert.ok(checks.body >= 7.0, `HC body contrast ${checks.body}:1 < 7.0:1 AAA`);
        assert.ok(checks.link >= 7.0, `HC link contrast ${checks.link}:1 < 7.0:1 AAA`);
      }
    }

    assert.equal(summaryByTheme['auto-dark'].body, summaryByTheme.dark.body);
  } finally {
    await browser.close();
  }
});
