import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../config/test.config.mjs';

test('layout primitives and responsive grid utilities are present', async () => {
  const css = await read('dist/injecsia.css');
  for (const selector of [
    '.inj-container',
    '.inj-stack',
    '.inj-cluster',
    '.inj-sidebar',
    '.inj-switcher',
    '.inj-cover',
    '.inj-grid-cols-12',
    '.inj-grid-auto',
    '.inj-cq-xs',
  ]) {
    assert.ok(css.includes(selector), `missing layout primitive ${selector}`);
  }
});
