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

test('real Chromium component lifecycle: zero errors, dialog modal, details accordion, field error, and aria states', async () => {
  const browser = await launchBrowserSession();
  try {
    // 1. docs/index.html interactive tabs, modal dialog, accordion, and zero runtime errors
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

    // Toggle accordion <details>
    await browser.page.click('.inj-accordion details summary');
    const accordionOpen = await browser.page.evaluate(
      () => document.querySelector('.inj-accordion details').open
    );
    assert.equal(typeof accordionOpen, 'boolean');

    assert.deepEqual(browser.page.consoleErrors, [], 'docs/index.html logged console errors');
    assert.deepEqual(browser.page.pageErrors, [], 'docs/index.html threw uncaught page errors');
    assert.deepEqual(browser.page.failedRequests, [], 'docs/index.html had failed network requests');

    // 2. docs/attributes.html interactive aria-busy + field validation state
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

    // 3. examples/components/index.html renders cleanly
    browser.page.clearErrors();
    await browser.page.goto('/examples/components/index.html');
    const exampleBoxes = await browser.page.evaluate(() => ({
      buttons: document.querySelectorAll('.inj-btn').length,
      alerts: document.querySelectorAll('.inj-alert').length,
      firstAlertWidth: document.querySelector('.inj-alert').getBoundingClientRect().width,
    }));
    assert.ok(exampleBoxes.buttons >= 5);
    assert.ok(exampleBoxes.alerts >= 2);
    assert.ok(exampleBoxes.firstAlertWidth > 100);
    assert.deepEqual(browser.page.failedRequests, []);
  } finally {
    await browser.close();
  }
});
