import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { DOCS, DOCS_PAGES, read } from '../config/test.config.mjs';

test('keyboard focus-visible ring and skip-link rules exist in CSS', async () => {
  const css = await read('dist/injecsia.css');
  assert.ok(css.includes(':focus-visible'));
  assert.ok(css.includes('.inj-skip-link:focus-visible'));
  assert.ok(css.includes('[inert]'));
});

test('all docs pages provide skip link and main landmark for keyboard navigation', async () => {
  for (const page of DOCS_PAGES) {
    const html = await readFile(path.join(DOCS, page), 'utf8');
    assert.ok(html.includes('href="#main"'), `${page}: missing #main skip target`);
    assert.ok(html.includes('id="main"'), `${page}: missing main landmark`);
  }
});
