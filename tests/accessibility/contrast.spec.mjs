import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../config/test.config.mjs';

test('high-contrast, forced-colors, and kbd contrast protections are intact', async () => {
  const css = await read('dist/injecsia.css');
  assert.ok(css.includes('[data-theme="hc"]'));
  assert.ok(css.includes('prefers-contrast: more'));
  assert.ok(css.includes('forced-colors: active'));
  assert.ok(/kbd\s*\{[^}]*color:\s*var\(--inj-color-fg\)/s.test(css));
});
