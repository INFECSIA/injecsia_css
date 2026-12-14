import test from 'node:test';
import assert from 'node:assert/strict';
import { DOCS_PAGES, read } from '../config/test.config.mjs';
import { launchBrowserSession } from '../helpers/chromium-cdp.mjs';

test('motion safety and reduced-transparency accessibility CSS tokens hold', async () => {
  const css = await read('dist/injecsia.css');
  assert.ok(css.includes('prefers-reduced-motion: reduce'));
  assert.ok(css.includes('[class*="inj-anim-"]'));
  assert.ok(css.includes('prefers-reduced-transparency: reduce'));
  assert.ok(css.includes('--inj-target-size: 2.75rem'));
});

test('Chromium DOM accessibility invariants pass across all docs pages and example apps', async () => {
  const browser = await launchBrowserSession();
  try {
    const pagesToAudit = [
      ...DOCS_PAGES.map((p) => `/docs/${p}`),
      '/examples/basic-html/index.html',
      '/examples/components/index.html',
      '/examples/forms/index.html',
      '/examples/dashboard/index.html',
    ];

    for (const urlPath of pagesToAudit) {
      await browser.page.goto(urlPath);
      const report = await browser.page.evaluate(() => {
        const htmlLang = document.documentElement.getAttribute('lang');
        const h1Count = Array.from(document.querySelectorAll('h1')).filter(
          (el) => !el.closest('.demo-type-stack, .demo-element')
        ).length;
        const hasMain = Boolean(document.querySelector('main'));

        // Heading level sequence check (no skipping more than +1 level, ignoring hidden dialogs/specimens)
        const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'))
          .filter((el) => !el.closest('dialog:not([open]), .demo-type-stack, .demo-element'))
          .map((el) => Number(el.tagName[1]));
        const headingSkips = [];
        for (let i = 1; i < headings.length; i++) {
          if (headings[i] - headings[i - 1] > 1) {
            headingSkips.push(`h${headings[i - 1]}->h${headings[i]}`);
          }
        }

        // Images must carry alt attributes
        const missingAlt = Array.from(document.querySelectorAll('img')).filter(
          (img) => !img.hasAttribute('alt')
        ).length;

        // Visible form controls must carry an accessible name (label, aria-label, or aria-labelledby)
        const unlabeledInputs = [];
        for (const el of document.querySelectorAll('input, select, textarea')) {
          if (el.type === 'hidden' || el.closest('[hidden], dialog:not([open])')) continue;
          const id = el.getAttribute('id');
          const hasForLabel = id ? Boolean(document.querySelector(`label[for="${CSS.escape(id)}"]`)) : false;
          const wrappedByLabel = Boolean(el.closest('label'));
          const hasAria = Boolean(el.getAttribute('aria-label') || el.getAttribute('aria-labelledby'));
          if (!hasForLabel && !wrappedByLabel && !hasAria) {
            unlabeledInputs.push(el.tagName.toLowerCase() + (id ? `#${id}` : ''));
          }
        }

        // Every aria-controls / aria-labelledby / aria-describedby ID reference must exist
        const brokenAriaRefs = [];
        for (const attr of ['aria-controls', 'aria-labelledby', 'aria-describedby']) {
          for (const el of document.querySelectorAll(`[${attr}]`)) {
            const ids = el.getAttribute(attr).trim().split(/\s+/);
            for (const targetId of ids) {
              if (!document.getElementById(targetId)) {
                brokenAriaRefs.push(`${attr}="${targetId}"`);
              }
            }
          }
        }

        // Accessible names on buttons and links
        const emptyInteractive = [];
        for (const el of document.querySelectorAll('button, a[href]')) {
          if (el.closest('[hidden], dialog:not([open])')) continue;
          const text = (el.textContent || '').trim();
          const aria = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title');
          const imgAlt = el.querySelector('img[alt]:not([alt=""])');
          if (!text && !aria && !imgAlt) {
            emptyInteractive.push(el.tagName.toLowerCase());
          }
        }

        return {
          htmlLang,
          h1Count,
          hasMain,
          headingSkips,
          missingAlt,
          unlabeledInputs,
          brokenAriaRefs,
          emptyInteractive,
        };
      });

      assert.ok(report.htmlLang, `${urlPath}: missing <html lang>`);
      assert.equal(report.h1Count, 1, `${urlPath}: expected 1 <h1>, found ${report.h1Count}`);
      assert.equal(report.hasMain, true, `${urlPath}: missing <main> landmark`);
      assert.deepEqual(report.headingSkips, [], `${urlPath}: heading hierarchy skip`);
      assert.equal(report.missingAlt, 0, `${urlPath}: <img> missing alt attribute`);
      assert.deepEqual(report.unlabeledInputs, [], `${urlPath}: unlabeled inputs`);
      assert.deepEqual(report.brokenAriaRefs, [], `${urlPath}: broken ARIA ID references`);
      assert.deepEqual(report.emptyInteractive, [], `${urlPath}: buttons/links missing accessible name`);
    }

    // Verify prefers-reduced-motion media feature disables helper animation durations in Chromium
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
