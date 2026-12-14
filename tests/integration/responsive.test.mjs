import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../config/test.config.mjs';

test('responsive breakpoints, container queries, RTL, print, and motion safety are present', async () => {
  const css = await read('dist/injecsia.css');

  for (const width of [640, 768, 1024, 1280, 1536]) {
    assert.ok(css.includes(`min-width:${width}px`), `missing breakpoint ${width}`);
  }

  for (const needle of [
    '@media (pointer: coarse)',
    '@container',
    '@media print',
    '[dir="rtl"]',
    'prefers-reduced-motion: reduce',
  ]) {
    assert.ok(css.includes(needle), `missing responsive/output rule ${needle}`);
  }
});
