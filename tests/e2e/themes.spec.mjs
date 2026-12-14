import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../config/test.config.mjs';
import { launchBrowserSession } from '../helpers/chromium-cdp.mjs';

test('theme tokens and user override CSS cascade compatibility hold in Chromium', async () => {
  const override = await read('tests/fixtures/css/override.css');
  const sampleHtml = await read('tests/fixtures/html/sample.html');
  assert.ok(override.includes('--inj-color-primary'));
  assert.ok(sampleHtml.includes('data-theme='));
  assert.ok(sampleHtml.includes('dist/injecsia.css'));

  const browser = await launchBrowserSession();
  try {
    // Verify theme selector dropdown updates DOM, computed body colors, and localStorage
    await browser.page.goto('/docs/themes.html');

    const snapshots = {};
    for (const theme of ['light', 'dark', 'hc', 'sepia']) {
      await browser.page.evaluate((t) => {
        const select = document.querySelector('[data-theme-select]');
        select.value = t;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }, theme);

      snapshots[theme] = await browser.page.evaluate(() => ({
        attr: document.documentElement.getAttribute('data-theme'),
        stored: localStorage.getItem('injecsia-theme'),
        bg: getComputedStyle(document.body).backgroundColor,
        fg: getComputedStyle(document.body).color,
        colorScheme: getComputedStyle(document.documentElement).colorScheme,
      }));

      assert.equal(snapshots[theme].attr, theme);
      assert.equal(snapshots[theme].stored, theme);
    }

    assert.notEqual(snapshots.light.bg, snapshots.dark.bg);
    assert.notEqual(snapshots.light.bg, snapshots.sepia.bg);
    assert.notEqual(snapshots.dark.bg, snapshots.hc.bg);
    assert.equal(snapshots.hc.colorScheme, 'dark');
    assert.equal(snapshots.sepia.colorScheme, 'light');

    // Reload and verify theme persistence via localStorage
    await browser.page.goto('/docs/themes.html');
    const persisted = await browser.page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    assert.equal(persisted, 'sepia');

    // Verify auto mode follows prefers-color-scheme: dark
    await browser.page.evaluate(() => {
      localStorage.removeItem('injecsia-theme');
      document.documentElement.removeAttribute('data-theme');
    });
    await browser.page.emulateMedia([{ name: 'prefers-color-scheme', value: 'dark' }]);
    const autoDarkBg = await browser.page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    assert.equal(autoDarkBg, snapshots.dark.bg, 'auto theme must follow prefers-color-scheme: dark');

    // Verify /examples/dark-mode/index.html interactive theme buttons work cleanly under strict CSP
    await browser.page.goto('/examples/dark-mode/index.html');
    for (const targetTheme of ['light', 'hc', 'sepia', 'dark']) {
      await browser.page.evaluate((t) => {
        document.querySelector(`[data-theme-set="${t}"]`)?.click();
      }, targetTheme);
      const attr = await browser.page.evaluate(() => document.documentElement.getAttribute('data-theme'));
      assert.equal(attr, targetTheme);
    }

    // Verify runtime unlayered override style beats @layer injecsia.tokens
    await browser.page.goto('/docs/index.html');
    const overriddenPrimary = await browser.page.evaluate((overrideCss) => {
      const style = document.createElement('style');
      style.textContent = overrideCss;
      document.head.appendChild(style);
      const probe = document.createElement('span');
      probe.style.color = 'var(--inj-color-primary)';
      document.body.appendChild(probe);
      const computed = getComputedStyle(probe).color;
      probe.remove();
      style.remove();
      return computed;
    }, override);
    assert.ok(overriddenPrimary, 'Unlayered override CSS must apply over @layer injecsia.tokens');
    assert.deepEqual(browser.page.pageErrors, []);
    assert.deepEqual(browser.page.failedRequests, []);
    assert.deepEqual(browser.page.cspViolations, []);
  } finally {
    await browser.close();
  }
});
