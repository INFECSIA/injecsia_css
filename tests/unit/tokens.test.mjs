import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../config/test.config.mjs';

test('all used custom properties are defined', async () => {
  const css = await read('dist/injecsia.css');
  const defined = new Set();
  const definition = /(--inj-[a-z0-9-_]+)\s*:/gi;
  let match;
  while ((match = definition.exec(css))) defined.add(match[1]);

  const missing = new Set();
  const usage = /var\(\s*(--inj-[a-z0-9-_]+)\s*([^)]*)\)/gi;
  while ((match = usage.exec(css))) {
    const name = match[1];
    const hasFallback = match[2].trim().startsWith(',');
    if (!defined.has(name) && !hasFallback) missing.add(name);
  }

  assert.deepEqual([...missing], [], `undefined tokens: ${[...missing].join(', ')}`);
  assert.ok(defined.size >= 150, `expected 150+ tokens, found ${defined.size}`);
});

test('target size and legacy prefix invariants hold', async () => {
  const css = await read('dist/injecsia.css');
  assert.ok(css.includes('--inj-target-size: 2.75rem'), 'missing 44px target size token');
  assert.ok(!css.includes('--u-'), 'legacy custom property prefix found');
});
