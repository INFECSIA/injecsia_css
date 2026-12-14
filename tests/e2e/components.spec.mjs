import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../config/test.config.mjs';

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
