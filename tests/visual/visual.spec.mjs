import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import path from 'node:path';
import { ROOT, read } from '../config/test.config.mjs';

test('visual fixture and screenshot baseline directory are present', async () => {
  await access(path.join(ROOT, 'tests', 'visual', 'screenshots', '.gitkeep'));
  const sample = await read('tests/fixtures/html/sample.html');
  assert.ok(sample.includes('<main'));
});
