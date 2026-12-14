import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../config/test.config.mjs';

test('all five themes and forced-colors media rules are bundled', async () => {
  const css = await read('dist/injecsia.css');

  for (const needle of [
    '[data-theme="light"]',
    '[data-theme="dark"]',
    '[data-theme="hc"]',
    '[data-theme="sepia"]',
    ':root:not([data-theme])',
    'prefers-color-scheme: dark',
    'prefers-contrast: more',
    'forced-colors: active',
    'prefers-reduced-transparency: reduce',
  ]) {
    assert.ok(css.includes(needle), `missing theme rule ${needle}`);
  }
});
