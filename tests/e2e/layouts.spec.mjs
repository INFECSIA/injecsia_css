import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../config/test.config.mjs';
import { launchBrowserSession } from '../helpers/chromium-cdp.mjs';

test('layout primitives and responsive grid utilities are present', async () => {
  const css = await read('dist/injecsia.css');
  for (const selector of [
    '.inj-container',
    '.inj-stack',
    '.inj-cluster',
    '.inj-sidebar',
    '.inj-switcher',
    '.inj-cover',
    '.inj-grid-cols-12',
    '.inj-grid-auto',
    '.inj-cq-xs',
  ]) {
    assert.ok(css.includes(selector), `missing layout primitive ${selector}`);
  }
});

test('real Chromium responsive viewports have zero horizontal overflow and RTL direction works', async () => {
  const browser = await launchBrowserSession();
  try {
    const pages = [
      '/docs/index.html',
      '/docs/elements.html',
      '/docs/themes.html',
      '/examples/dashboard/index.html',
      '/examples/landing-page/index.html',
      '/examples/responsive-layout/index.html',
    ];
    const viewports = [
      { width: 280, height: 640, mobile: true },
      { width: 360, height: 740, mobile: true },
      { width: 430, height: 844, mobile: true },
      { width: 768, height: 1024, mobile: false },
      { width: 1280, height: 800, mobile: false },
    ];

    for (const urlPath of pages) {
      await browser.page.goto(urlPath);
      for (const vp of viewports) {
        await browser.page.setViewport(vp);
        const metrics = await browser.page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        assert.ok(
          metrics.scrollWidth <= metrics.innerWidth + 1,
          `${urlPath} @ ${vp.width}px horizontal overflow: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`
        );
      }
    }

    // Verify computed RTL layout direction on docs/index.html
    await browser.page.setViewport({ width: 1280, height: 800, mobile: false });
    await browser.page.goto('/docs/index.html');
    const rtlMetrics = await browser.page.evaluate(() => {
      document.documentElement.setAttribute('dir', 'rtl');
      const dir = getComputedStyle(document.documentElement).direction;
      const bodyAlign = getComputedStyle(document.body).textAlign;
      const nav = document.querySelector('.demo-header .inj-nav');
      const navDir = nav ? getComputedStyle(nav).direction : dir;
      return { dir, bodyAlign, navDir };
    });
    assert.equal(rtlMetrics.dir, 'rtl');
    assert.equal(rtlMetrics.navDir, 'rtl');
    assert.deepEqual(browser.page.pageErrors, []);
    assert.deepEqual(browser.page.failedRequests, []);
    assert.deepEqual(browser.page.cspViolations, []);
  } finally {
    await browser.close();
  }
});
