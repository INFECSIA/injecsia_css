import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { DOCS, DOCS_PAGES, read } from '../config/test.config.mjs';
import { launchBrowserSession } from '../helpers/chromium-cdp.mjs';

test('keyboard focus-visible ring, skip-link, and inert rules exist in CSS and HTML', async () => {
  const css = await read('dist/injecsia.css');
  assert.ok(css.includes(':focus-visible'));
  assert.ok(css.includes('.inj-skip-link:focus-visible'));
  assert.ok(css.includes('[inert]'));

  for (const page of DOCS_PAGES) {
    const html = await readFile(path.join(DOCS, page), 'utf8');
    assert.ok(html.includes('href="#main"'), `${page}: missing #main skip target`);
    assert.ok(html.includes('id="main"'), `${page}: missing main landmark`);
  }
});

test('real Chromium keyboard navigation: skip link, ARIA tabs (LTR & RTL), and dialog Escape', async () => {
  const browser = await launchBrowserSession();
  try {
    await browser.page.goto('/docs/index.html');

    // 1. Tab once from document start -> focus lands on .inj-skip-link with visible focus ring
    await browser.page.pressKey('Tab');
    const skipState = await browser.page.evaluate(() => {
      const el = document.activeElement;
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return {
        className: el.className,
        href: el.getAttribute('href'),
        width: rect.width,
        height: rect.height,
        top: rect.top,
        outlineWidth: parseFloat(style.outlineWidth),
      };
    });
    assert.ok(skipState.className.includes('inj-skip-link'));
    assert.equal(skipState.href, '#main');
    assert.ok(skipState.top >= 0 && skipState.width > 40, 'skip-link must become visible on keyboard Tab');
    assert.ok(skipState.outlineWidth > 0, 'skip-link must display visible :focus-visible outline');

    // 2. Focus first tab in .inj-tabs and verify real ArrowRight / End / Home / ArrowLeft switching
    await browser.page.evaluate(() => {
      const tab = document.querySelector('.inj-tabs [role="tab"]');
      tab.scrollIntoView({ block: 'center' });
      tab.focus();
    });

    await browser.page.pressKey('ArrowRight');
    const afterRight = await browser.page.evaluate(() => {
      const active = document.activeElement;
      const tabs = Array.from(document.querySelectorAll('.inj-tabs [role="tab"]'));
      return {
        activeIndex: tabs.indexOf(active),
        selected: tabs.map((t) => t.getAttribute('aria-selected')),
        panelsHidden: tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')).hidden),
      };
    });
    assert.equal(afterRight.activeIndex, 1);
    assert.deepEqual(afterRight.selected, ['false', 'true', 'false']);
    assert.deepEqual(afterRight.panelsHidden, [true, false, true]);

    await browser.page.pressKey('End');
    const afterEnd = await browser.page.evaluate(() => {
      const tabs = Array.from(document.querySelectorAll('.inj-tabs [role="tab"]'));
      return tabs.indexOf(document.activeElement);
    });
    assert.equal(afterEnd, 2);

    await browser.page.pressKey('Home');
    const afterHome = await browser.page.evaluate(() => {
      const tabs = Array.from(document.querySelectorAll('.inj-tabs [role="tab"]'));
      return tabs.indexOf(document.activeElement);
    });
    assert.equal(afterHome, 0);

    // Verify RTL reverses ArrowLeft/ArrowRight tab movement
    await browser.page.evaluate(() => {
      document.documentElement.setAttribute('dir', 'rtl');
      const tab = document.querySelector('.inj-tabs [role="tab"]');
      tab.focus();
    });
    await browser.page.pressKey('ArrowLeft');
    const afterRtlLeft = await browser.page.evaluate(() => {
      const tabs = Array.from(document.querySelectorAll('.inj-tabs [role="tab"]'));
      return tabs.indexOf(document.activeElement);
    });
    assert.equal(afterRtlLeft, 1, 'RTL ArrowLeft should advance forward to second tab');
    await browser.page.evaluate(() => document.documentElement.setAttribute('dir', 'ltr'));

    // 3. Open <dialog> and dismiss via real Escape key
    await browser.page.click('[data-dialog-open="demo-dialog"]');
    const isOpen = await browser.page.evaluate(() => document.getElementById('demo-dialog').open);
    assert.equal(isOpen, true);

    await browser.page.pressKey('Escape');
    const isClosed = await browser.page.evaluate(() => !document.getElementById('demo-dialog').open);
    assert.equal(isClosed, true, 'Escape key must close modal dialog');
    assert.deepEqual(browser.page.pageErrors, []);
    assert.deepEqual(browser.page.failedRequests, []);
    assert.deepEqual(browser.page.cspViolations, []);
  } finally {
    await browser.close();
  }
});
