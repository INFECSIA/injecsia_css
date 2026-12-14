import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import path from 'node:path';
import { META } from '../../build/config/build.config.mjs';
import {
  DIST,
  REQUIRED_BUNDLES,
  assertBalanced,
  read,
} from '../config/test.config.mjs';

test('dist bundles and quality reports exist', async () => {
  for (const file of [...REQUIRED_BUNDLES, 'quality-report.json']) {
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

test('single-source metadata matches across package, dist, and docs', async () => {
  const pkg = JSON.parse(await read('package.json'));
  assert.equal(pkg.name, META.name);
  assert.equal(pkg.version, META.version);
  assert.equal(pkg.author, META.author);
  assert.equal(pkg.scripts.prepack, 'npm run build');

  const css = await read('dist/injecsia.css');
  assert.ok(
    css.startsWith(`/*! ${META.displayName} v${META.version} "${META.codename}" build ${META.build}`),
    'bundle banner does not carry the expected identity'
  );

  const stats = JSON.parse(await read('dist/stats.json'));
  assert.equal(stats.displayName, META.displayName);
  assert.equal(stats.author, META.author);
  assert.equal(stats.build, META.build);
  assert.equal(stats.codename, META.codename);

  const nav = JSON.parse(await read('docs/config/navigation.json'));
  assert.equal(nav.version, META.version);
  assert.equal(nav.build, META.build);
  assert.equal(nav.codename, META.codename);

  for (const file of ['package.json', 'README.md', 'build/index.mjs', 'docs/index.html']) {
    const text = await read(file);
    assert.ok(!/unicss/i.test(text), `${file}: legacy name found`);
  }
});
