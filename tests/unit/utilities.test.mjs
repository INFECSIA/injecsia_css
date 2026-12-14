import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../config/test.config.mjs';

test('generated and static utility surface is complete without legacy prefixes', async () => {
  const css = await read('dist/injecsia.css');
  assert.ok(!/\.u-[a-z]/.test(css), 'legacy .u- class prefix found');

  for (const needle of [
    '.inj-sr-only',
    '.inj-not-sr-only',
    '.inj-skip-link',
    '.inj-md-text-lg',
    '.inj-md-flex',
    '.inj-2xl-grid-cols-3',
    '.inj-min-h-screen',
    '.inj-max-w-prose',
    '.inj-md-max-w-prose',
    '.inj-md-min-h-screen',
    '.inj-size-4',
    '.inj-lg-order-2',
  ]) {
    assert.ok(css.includes(needle), `missing utility ${needle}`);
  }
});
