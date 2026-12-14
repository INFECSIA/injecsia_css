import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { DOCS_PAGES, ROOT, read } from '../config/test.config.mjs';
import { launchBrowserSession } from '../helpers/chromium-cdp.mjs';

const EXAMPLE_PAGES = [
  '/examples/basic-html/index.html',
  '/examples/components/index.html',
  '/examples/dark-mode/index.html',
  '/examples/dashboard/index.html',
  '/examples/forms/index.html',
  '/examples/landing-page/index.html',
  '/examples/responsive-layout/index.html',
];

test('motion safety and reduced-transparency accessibility CSS tokens hold', async () => {
  const css = await read('dist/injecsia.css');
  assert.ok(css.includes('prefers-reduced-motion: reduce'));
  assert.ok(css.includes('[class*="inj-anim-"]'));
  assert.ok(css.includes('prefers-reduced-transparency: reduce'));
  assert.ok(css.includes('--inj-target-size: 2.75rem'));
});

test('real axe-core WCAG 2.1/2.2 A & AA audit passes with zero violations across all docs and examples (AUD-006)', async () => {
  const axeSource = await readFile(path.join(ROOT, 'node_modules', 'axe-core', 'axe.min.js'), 'utf8');
  const browser = await launchBrowserSession();

  try {
    const pagesToAudit = [
      ...DOCS_PAGES.map((p) => `/docs/${p}`),
      ...EXAMPLE_PAGES,
    ];

    for (const urlPath of pagesToAudit) {
      await browser.page.goto(urlPath);
      const violations = await browser.page.evaluate(async (src) => {
        (0, eval)(src);
        const result = await window.axe.run(document, {
          runOnly: {
            type: 'tag',
            values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
          },
        });
        return result.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          help: v.help,
          nodes: v.nodes.slice(0, 3).map((n) => n.html),
        }));
      }, axeSource);

      assert.deepEqual(
        violations,
        [],
        `axe-core found ${violations.length} violation(s) on ${urlPath}: ${JSON.stringify(violations)}`
      );
    }

    // Verify prefers-reduced-motion clamps animated elements in live Chromium
    await browser.page.goto('/docs/animations.html');
    await browser.page.emulateMedia([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    const duration = await browser.page.evaluate(() => {
      const box = document.createElement('div');
      box.className = 'inj-anim-bounce';
      document.body.appendChild(box);
      const sec = parseFloat(getComputedStyle(box).animationDuration);
      box.remove();
      return sec;
    });
    assert.ok(
      duration <= 0.01,
      `Expected reduced-motion .inj-anim-bounce animationDuration <= 0.01s, got ${duration}s`
    );
  } finally {
    await browser.close();
  }
});
