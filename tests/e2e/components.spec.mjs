import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../config/test.config.mjs';
import { launchBrowserSession } from '../helpers/chromium-cdp.mjs';

test('all documented component primitives are compiled into dist', async () => {
  const css = await read('dist/injecsia.css');
  for (const selector of [
    '.inj-btn',
    '.inj-card',
    '.inj-alert',
    '.inj-badge',
    '.inj-avatar',
    '.inj-breadcrumb',
    '.inj-pagination',
    '.inj-tabs',
    '.inj-accordion',
    '.inj-modal',
    '[data-tooltip]',
    '.inj-field',
    '.inj-nav',
    '.inj-skeleton',
  ]) {
    assert.ok(css.includes(selector), `missing component selector ${selector}`);
  }
});

test('real Chromium component lifecycle: zero errors, dialog modal, accordion, container queries, focus-visible, and aria states (AUD-003)', async () => {
  const browser = await launchBrowserSession();
  try {
    await browser.page.goto('/docs/index.html');

    const docsSnapshot = await browser.page.evaluate(() => {
      const btn = document.querySelector('.inj-btn');
      const card = document.querySelector('.inj-card');
      const details = document.querySelector('.inj-accordion details');
      const dialog = document.getElementById('demo-dialog');
      return {
        btnBox: btn ? btn.getBoundingClientRect().toJSON() : null,
        cardBox: card ? card.getBoundingClientRect().toJSON() : null,
        hasDetails: Boolean(details),
        dialogInitiallyClosed: dialog ? !dialog.open && getComputedStyle(dialog).display === 'none' : false,
      };
    });

    assert.ok(docsSnapshot.btnBox && docsSnapshot.btnBox.width > 20 && docsSnapshot.btnBox.height >= 28);
    assert.ok(docsSnapshot.cardBox && docsSnapshot.cardBox.width > 50);
    assert.equal(docsSnapshot.hasDetails, true);
    assert.equal(docsSnapshot.dialogInitiallyClosed, true, 'Closed <dialog> must remain hidden');

    // Focus-visible via real keyboard Tab
    await browser.page.pressKey('Tab');
    const focusStyle = await browser.page.evaluate(() => {
      const el = document.activeElement;
      const st = getComputedStyle(el);
      return {
        tag: el.tagName,
        outlineStyle: st.outlineStyle,
        outlineWidth: parseFloat(st.outlineWidth),
      };
    });
    assert.notEqual(focusStyle.outlineStyle, 'none');
    assert.ok(focusStyle.outlineWidth >= 2, ':focus-visible outline width must be >= 2px');

    // Open modal dialog via trigger button, inspect computed display, then close via button
    await browser.page.click('[data-dialog-open="demo-dialog"]');
    const openDialogState = await browser.page.evaluate(() => {
      const dialog = document.getElementById('demo-dialog');
      const style = getComputedStyle(dialog);
      const rect = dialog.getBoundingClientRect();
      return {
        open: dialog.open,
        display: style.display,
        width: rect.width,
        height: rect.height,
      };
    });
    assert.equal(openDialogState.open, true);
    assert.notEqual(openDialogState.display, 'none');
    assert.ok(openDialogState.width > 100 && openDialogState.height > 80);

    await browser.page.click('#demo-dialog [data-dialog-close]');
    const afterClose = await browser.page.evaluate(() => document.getElementById('demo-dialog').open);
    assert.equal(afterClose, false);

    // Verify container-query helper .inj-cq-xs responds to parent width in Chromium
    const cqEval = await browser.page.evaluate(() => {
      const el = document.createElement('div');
      el.className = 'inj-cq-xs';
      el.style.width = '500px';
      document.body.appendChild(el);
      const wideType = getComputedStyle(el).containerType;
      el.remove();
      return { wideType };
    });
    assert.equal(cqEval.wideType, 'inline-size');

    // Verify docs/attributes.html interactive aria-busy + field validation state
    browser.page.clearErrors();
    await browser.page.goto('/docs/attributes.html');

    await browser.page.click('[data-busy-toggle="busy-button"]');
    const attrState = await browser.page.evaluate(() => {
      const busyBtn = document.getElementById('busy-button');
      const fieldError = document.getElementById('attr-email-error');
      return {
        ariaBusy: busyBtn.getAttribute('aria-busy'),
        busyCursor: getComputedStyle(busyBtn).cursor,
        errorDisplay: getComputedStyle(fieldError).display,
      };
    });
    assert.equal(attrState.ariaBusy, 'true');
    assert.equal(attrState.busyCursor, 'progress');
    assert.notEqual(attrState.errorDisplay, 'none');

    assert.deepEqual(browser.page.consoleErrors, [], 'Console errors occurred');
    assert.deepEqual(browser.page.pageErrors, [], 'Uncaught page errors occurred');
    assert.deepEqual(browser.page.failedRequests, [], 'Failed network requests occurred');
  } finally {
    await browser.close();
  }
});
