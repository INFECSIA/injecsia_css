import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../config/test.config.mjs';
import {
  BREAKPOINTS,
  SPACES,
  generateUtilities,
  generateAnimationUtilities,
  extractKeyframeNames,
} from '../../generators/index.mjs';

test('100+ keyframes and matching animation helpers', async () => {
  const stats = JSON.parse(await read('dist/stats.json'));
  assert.ok(stats.keyframes >= 100, `expected 100+, found ${stats.keyframes}`);

  const css = await read('dist/injecsia.css');
  for (const name of stats.animations) {
    if (name.startsWith('scroll-')) continue;
    assert.ok(
      css.includes(`.inj-anim-${name} {`) || css.includes(`.inj-anim-${name}{`),
      `missing helper .inj-anim-${name}`
    );
  }
});

test('generator exports match expected scales and output', () => {
  assert.equal(BREAKPOINTS.length, 5);
  assert.ok(SPACES.length >= 30);

  const extracted = extractKeyframeNames('@keyframes inj-fade-in{} @keyframes inj-scroll-fade{}');
  assert.deepEqual(extracted, ['fade-in', 'scroll-fade']);

  const animCss = generateAnimationUtilities(extracted);
  assert.ok(animCss.includes('.inj-anim-fade-in'));
  assert.ok(!animCss.includes('.inj-anim-scroll-fade'));

  const utilCss = generateUtilities();
  assert.ok(utilCss.includes('@layer injecsia.utilities'));
  assert.ok(utilCss.includes('.inj-md-flex{display:flex}'));
});
