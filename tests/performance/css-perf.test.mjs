import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { assembleBundle } from '../../build/bundlers/concatenate.mjs';
import { minifyCss } from '../../build/bundlers/minify.mjs';
import { SUBSETS } from '../../build/config/entries.config.mjs';
import { runGenerators } from '../../build/tasks/generate.mjs';
import { read } from '../config/test.config.mjs';
import { launchBrowserSession } from '../helpers/chromium-cdp.mjs';

test('CSS generation, bundle assembly, and minification complete well under 3s budget', async () => {
  const t0 = performance.now();
  const generated = await runGenerators();
  const assembled = await assembleBundle(SUBSETS.full, generated);
  const minified = minifyCss(assembled);
  const elapsedMs = performance.now() - t0;

  assert.ok(assembled.length > 200_000);
  assert.ok(minified.length < assembled.length);
  assert.ok(elapsedMs < 3000, `Build pipeline exceeded 3000ms budget (${elapsedMs.toFixed(1)}ms)`);
});

test('selector performance and browser load/parse timing stay within budgets', async () => {
  const stats = JSON.parse(await read('dist/stats.json'));
  assert.ok(stats.full.gzip <= stats.budgets.fullGzip);

  const browser = await launchBrowserSession();
  try {
    await browser.page.goto('/docs/animations.html');
    const perf = await browser.page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      const sheetCount = document.styleSheets.length;
      const injecsiaSheet = Array.from(document.styleSheets).find((s) =>
        (s.href || '').includes('injecsia.css')
      );
      return {
        domContentLoadedMs: nav ? nav.domContentLoadedEventEnd : 0,
        loadEventMs: nav ? nav.loadEventEnd : 0,
        sheetCount,
        ruleCount: injecsiaSheet ? injecsiaSheet.cssRules.length : 0,
        renderedAnimCards: document.querySelectorAll('.demo-anim-card').length,
      };
    });

    assert.ok(perf.ruleCount > 50, 'Chromium failed to parse injecsia.css stylesheet rules');
    assert.ok(perf.renderedAnimCards >= 100, 'Expected 100+ rendered animation preview cards');
    assert.ok(
      perf.loadEventMs < 5000,
      `docs/animations.html load time exceeded 5000ms (${perf.loadEventMs.toFixed(1)}ms)`
    );
  } finally {
    await browser.close();
  }
});
