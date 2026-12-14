import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { analyzeCss, sha256 } from '../../build/analyzers/css-analyzer.mjs';
import { assembleBundle } from '../../build/bundlers/concatenate.mjs';
import { minifyCss } from '../../build/bundlers/minify.mjs';
import { SUBSETS } from '../../build/config/entries.config.mjs';
import { runGenerators } from '../../build/tasks/generate.mjs';
import { DIST, read } from '../config/test.config.mjs';

test('CSS AST analyzer reports zero duplicate declarations, colliding rules, or token cycles', async () => {
  const css = await read('dist/injecsia.css');
  const report = analyzeCss(css, { label: 'dist/injecsia.css' });

  assert.equal(report.duplicateDeclarations.length, 0, JSON.stringify(report.duplicateDeclarations));
  assert.equal(report.collidingRules.length, 0, JSON.stringify(report.collidingRules));
  assert.equal(report.tokens.undefinedRequiredTokens.length, 0, JSON.stringify(report.tokens.undefinedRequiredTokens));
  assert.equal(report.tokens.cycles.length, 0, JSON.stringify(report.tokens.cycles));
  assert.ok(report.ruleCount > 3000);
  assert.ok(report.keyframeCount >= 100);
  assert.ok(report.tokens.declaredCount >= 180);
});

test('progressive enhancement features keep universal baseline support', async () => {
  const report = JSON.parse(await read('dist/quality-report.json'));
  const features = report.quality.progressiveFeatures;
  for (const key of Object.keys(features)) {
    assert.equal(features[key], true, `Expected progressive feature ${key} to be enabled`);
  }
});

test('bundle output and minification are deterministic across consecutive runs', async () => {
  const generated = await runGenerators();
  const runA = await assembleBundle(SUBSETS.full, generated);
  const runB = await assembleBundle(SUBSETS.full, generated);
  assert.equal(sha256(runA), sha256(runB), 'assembleBundle must be deterministic');
  assert.equal(sha256(minifyCss(runA)), sha256(minifyCss(runB)), 'minifyCss must be deterministic');
});

test('dist/stats.json SHA-256 checksums match actual distribution files', async () => {
  const stats = JSON.parse(await read('dist/stats.json'));
  for (const file of stats.files) {
    const rawBuf = await readFile(path.join(DIST, file.name));
    const minBuf = await readFile(path.join(DIST, file.min));
    assert.equal(sha256(rawBuf), file.sha256, `${file.name} raw checksum mismatch`);
    assert.equal(sha256(minBuf), file.minSha256, `${file.min} min checksum mismatch`);
  }
});
