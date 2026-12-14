import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { ROOT, REQUIRED_BUNDLES, read } from '../config/test.config.mjs';

test('package.json defines prepack, Node >=22 engines, and valid exports (AUD-002)', async () => {
  const pkg = JSON.parse(await read('package.json'));
  const lock = JSON.parse(await read('package-lock.json'));
  const nvmrc = (await read('.nvmrc')).trim();

  assert.equal(pkg.scripts.prepack, 'npm run build');
  assert.equal(pkg.engines?.node, '>=22');
  assert.equal(lock.packages?.['']?.engines?.node, '>=22');
  assert.equal(nvmrc, '22');
  assert.ok(Number(process.versions.node.split('.')[0]) >= 22);
  assert.equal(typeof globalThis.WebSocket, 'function');

  for (const [subpath, target] of Object.entries(pkg.exports)) {
    assert.ok(typeof target === 'string' && target.startsWith('./'), `Export ${subpath} invalid`);
  }
});

test('npm pack --dry-run includes all dist bundles and excludes internal directories', () => {
  const raw = execFileSync('npm', ['pack', '--dry-run', '--json'], {
    cwd: ROOT,
    encoding: 'utf8',
    timeout: 30000,
  });

  // npm pack executes prepack build script whose logs precede the JSON array on stdout
  const match = raw.match(/(\[\s*\{\s*"id":[\s\S]*\])\s*$/);
  assert.ok(match, `Expected JSON output from npm pack --dry-run --json, got:\n${raw.slice(0, 400)}`);
  assert.ok(raw.includes('injecsia.css'), 'Expected prepack build script to emit bundle summary');

  const parsed = JSON.parse(match[1]);
  const packInfo = Array.isArray(parsed) ? parsed[0] : parsed;
  const packedFiles = new Set((packInfo.files || []).map((f) => f.path));

  for (const bundle of REQUIRED_BUNDLES) {
    assert.ok(packedFiles.has(`dist/${bundle}`), `npm pack missing dist/${bundle}`);
  }
  assert.ok(packedFiles.has('dist/quality-report.json'), 'npm pack missing dist/quality-report.json');
  assert.ok(packedFiles.has('README.md'), 'npm pack missing README.md');
  assert.ok(packedFiles.has('LICENSE'), 'npm pack missing LICENSE');
  assert.ok(packedFiles.has('CHANGELOG.md'), 'npm pack missing CHANGELOG.md');
  assert.ok(packedFiles.has('src/index.css'), 'npm pack missing src/index.css');

  // Ensure dev/test/internal directories are never published to npm
  for (const file of packedFiles) {
    assert.ok(!file.startsWith('tests/'), `npm pack leaked test file: ${file}`);
    assert.ok(!file.startsWith('scripts/'), `npm pack leaked script file: ${file}`);
    assert.ok(!file.startsWith('.git'), `npm pack leaked hidden file: ${file}`);
  }
});
