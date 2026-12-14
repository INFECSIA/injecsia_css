import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import path from 'node:path';
import {
  DIST,
  REQUIRED_BUNDLES,
  assertBalanced,
  read,
} from '../config/test.config.mjs';

test('dist bundles exist', async () => {
  for (const file of REQUIRED_BUNDLES) {
    await access(path.join(DIST, file));
  }
});

test('bundles are structurally balanced and self-contained', async () => {
  for (const file of [
    'injecsia.css',
    'injecsia.min.css',
    'injecsia.core.css',
    'injecsia.animations.css',
    'injecsia.components.css',
  ]) {
    const css = await read(`dist/${file}`);
    assertBalanced(css, file);
    assert.ok(!css.includes('@import'), `${file} must not contain @import`);
  }
});

test('minified bundle is smaller and keeps calc spacing', async () => {
  const raw = await read('dist/injecsia.css');
  const min = await read('dist/injecsia.min.css');
  assert.ok(min.length < raw.length * 0.95, 'minifier did not reduce the bundle');
  assert.ok(!min.includes('calc(100%-'), 'minifier broke calc() whitespace');
});

test('brand, author, version, and legacy naming checks pass', async () => {
  const pkg = JSON.parse(await read('package.json'));
  assert.equal(pkg.name, 'injecsia');
  assert.equal(pkg.version, '1.3.7');
  assert.equal(pkg.author, 'INFECSIA');

  const css = await read('dist/injecsia.css');
  assert.ok(
    css.startsWith('/*! !NJECS!A v1.3.7 "Delta" build 3117'),
    'bundle banner does not carry the expected identity'
  );

  const stats = JSON.parse(await read('dist/stats.json'));
  assert.equal(stats.displayName, '!NJECS!A');
  assert.equal(stats.author, 'INFECSIA');
  assert.equal(stats.build, '3117');
  assert.equal(stats.codename, 'Delta');

  for (const file of ['package.json', 'README.md', 'build/index.mjs', 'docs/index.html']) {
    const text = await read(file);
    assert.ok(!/unicss/i.test(text), `${file}: legacy name found`);
  }
});
