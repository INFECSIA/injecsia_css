import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../config/test.config.mjs';

test('motion safety and reduced-transparency accessibility safeguards hold', async () => {
  const css = await read('dist/injecsia.css');
  assert.ok(css.includes('prefers-reduced-motion: reduce'));
  assert.ok(css.includes('[class*="inj-anim-"]'));
  assert.ok(css.includes('prefers-reduced-transparency: reduce'));
  assert.ok(css.includes('--inj-target-size: 2.75rem'));
});
