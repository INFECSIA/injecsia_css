import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import path from 'node:path';
import { LAYERS, SRC, read } from '../config/test.config.mjs';

test('cascade layer order matches the specification', async () => {
  const css = await read('dist/injecsia.css');
  const match = css.match(/@layer\s+([^;]+);/);
  assert.ok(match, 'layer statement is missing');
  const names = match[1].split(',').map((name) => name.trim());
  assert.deepEqual(names, LAYERS);
});

test('native CSS entries resolve all @import references', async () => {
  const entries = [
    'src/index.css',
    'src/entries/full.css',
    'src/entries/core.css',
    'src/entries/reset.css',
    'src/entries/tokens.css',
    'src/entries/utilities.css',
    'src/entries/animations.css',
    'src/entries/components.css',
    'src/entries/layers.css',
  ];

  for (const rel of entries) {
    const css = await read(rel);
    const dir = path.dirname(path.resolve(SRC, '..', rel));
    for (const [, target] of css.matchAll(/@import\s+url\(["']([^"']+)["']\)/g)) {
      await access(path.resolve(dir, target));
    }
  }
});

test('reset and element cascade safeguards hold', async () => {
  const reset = await read('src/foundations/reset/normalize.css');
  for (const selector of [':where(button)', ':where(a)', ':where(input, button, textarea, select)']) {
    assert.ok(reset.includes(selector), `reset lost ${selector}`);
  }
  assert.ok(!/^\s*button\s*\{/m.test(reset), 'reset still has a bare button selector');
  assert.ok(!/^\s*a\s*\{/m.test(reset), 'reset still has a bare anchor selector');

  const structure = await read('src/elements/structure.css');
  const structureRule = structure.match(/main,\s*article,[\s\S]*?display:\s*block;\s*\}/)?.[0] || '';
  assert.ok(!/\bdialog\b/.test(structureRule), 'closed dialogs must not be force-displayed');

  const full = await read('dist/injecsia.css');
  const fieldDefault = full.indexOf('.inj-field-error {');
  const fieldState = full.indexOf('.inj-field:has([aria-invalid="true"]) .inj-field-error {');
  assert.ok(fieldDefault !== -1 && fieldState > fieldDefault, 'field error cascade order broken');
});
