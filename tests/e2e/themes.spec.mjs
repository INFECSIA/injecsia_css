import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../config/test.config.mjs';

test('theme tokens and override fixture remain compatible', async () => {
  const override = await read('tests/fixtures/css/override.css');
  const sampleHtml = await read('tests/fixtures/html/sample.html');
  assert.ok(override.includes('--inj-color-primary'));
  assert.ok(sampleHtml.includes('data-theme='));
  assert.ok(sampleHtml.includes('dist/injecsia.css'));
});
