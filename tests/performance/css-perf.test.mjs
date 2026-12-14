import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { brotliCompressSync, gzipSync } from 'node:zlib';
import { assembleBundle } from '../../build/bundlers/concatenate.mjs';
import { minifyCss } from '../../build/bundlers/minify.mjs';
import { SUBSETS } from '../../build/config/entries.config.mjs';
import { runGenerators } from '../../build/tasks/generate.mjs';
import { read } from '../config/test.config.mjs';
import { launchBrowserSession } from '../helpers/chromium-cdp.mjs';

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

test('multi-run CSS generation, assembly, minification, gzip, and brotli budgets hold (AUD-009)', async () => {
  const timingsMs = [];
  const generated = await runGenerators();

  for (let i = 0; i < 5; i++) {
    const t0 = performance.now();
    const css = await assembleBundle(SUBSETS.full, generated);
    minifyCss(css);
    timingsMs.push(performance.now() - t0);
  }

  const medianBuildMs = median(timingsMs);
  assert.ok(medianBuildMs < 1500, `Median bundle assembly+minify ${medianBuildMs.toFixed(1)}ms >= 1500ms`);

  // Verify raw, minified, gzip, and brotli sizes across all 6 bundles + core+utilities
  const bundleStats = {};
  for (const [name, filename] of [
    ['core', 'injecsia.core.css'],
    ['utilities', 'injecsia.utilities.css'],
    ['full', 'injecsia.css'],
    ['components', 'injecsia.components.css'],
    ['animations', 'injecsia.animations.css'],
    ['tokens', 'injecsia.tokens.css'],
  ]) {
    const minFile = filename.replace(/\.css$/, '.min.css');
    const raw = await read(`dist/${filename}`);
    const min = await read(`dist/${minFile}`);
    const gzipBytes = gzipSync(Buffer.from(min, 'utf8'), { level: 9 }).length;
    const brotliBytes = brotliCompressSync(Buffer.from(min, 'utf8')).length;
    bundleStats[name] = {
      rawBytes: Buffer.byteLength(raw),
      minBytes: Buffer.byteLength(min),
      gzipBytes,
      brotliBytes,
    };
    assert.ok(brotliBytes <= gzipBytes, `${name}: Brotli size should be <= Gzip size`);
  }

  const statsJson = JSON.parse(await read('dist/stats.json'));
  assert.ok(bundleStats.core.gzipBytes <= statsJson.budgets.coreGzip);
  assert.ok(bundleStats.full.gzipBytes <= statsJson.budgets.fullGzip);
  assert.ok(statsJson.corePlusUtilitiesGzip <= statsJson.budgets.coreUtilitiesGzip);
});

test('repeated Chromium page loads measure style recalc, layout duration, and heap memory within budgets (AUD-009)', async () => {
  const browser = await launchBrowserSession();
  try {
    const runs = [];
    for (let i = 0; i < 3; i++) {
      await browser.page.goto('/docs/animations.html');
      const perf = await browser.page.evaluate(() => {
        const nav = performance.getEntriesByType('navigation')[0];
        const cssRes = performance
          .getEntriesByType('resource')
          .find((r) => r.name.includes('injecsia.css'));
        const sheet = Array.from(document.styleSheets).find((s) =>
          (s.href || '').includes('injecsia.css')
        );

        // Measure forced style recalculation + layout on live theme change
        const t0 = performance.now();
        document.documentElement.setAttribute('data-theme', 'dark');
        void document.body.offsetHeight;
        document.documentElement.setAttribute('data-theme', 'light');
        void document.body.offsetHeight;
        const themeToggleReflowMs = performance.now() - t0;

        return {
          loadEventMs: nav ? nav.loadEventEnd : 0,
          cssDurationMs: cssRes ? cssRes.duration : 0,
          ruleCount: sheet ? sheet.cssRules.length : 0,
          renderedAnimCards: document.querySelectorAll('.demo-anim-card').length,
          themeToggleReflowMs,
        };
      });

      const metrics = await browser.page.getMetrics();
      runs.push({ ...perf, ...metrics });
    }

    const medianLoadMs = median(runs.map((r) => r.loadEventMs));
    const medianRecalcMs = median(runs.map((r) => r.themeToggleReflowMs));
    const medianLayoutMs = median(runs.map((r) => (r.LayoutDuration || 0) * 1000));
    const medianHeapMb = median(runs.map((r) => (r.JSHeapUsedSize || 0) / (1024 * 1024)));

    assert.ok(runs[0].ruleCount > 50, 'Stylesheet failed to parse');
    assert.ok(runs[0].renderedAnimCards >= 100, 'Expected >= 100 animation cards');
    assert.ok(medianLoadMs < 3000, `Median page load ${medianLoadMs.toFixed(1)}ms >= 3000ms`);
    assert.ok(medianRecalcMs < 250, `Median theme reflow ${medianRecalcMs.toFixed(1)}ms >= 250ms`);
    assert.ok(medianLayoutMs < 500, `Median engine LayoutDuration ${medianLayoutMs.toFixed(1)}ms >= 500ms`);
    assert.ok(medianHeapMb > 0 && medianHeapMb < 128, `Unexpected JS heap usage ${medianHeapMb.toFixed(1)}MB`);
  } finally {
    await browser.close();
  }
});
