import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SRC = path.join(ROOT, 'src');
export const DIST = path.join(ROOT, 'dist');
export const DOCS = path.join(ROOT, 'docs');
export const EXAMPLES = path.join(ROOT, 'examples');
export const FIXTURES = path.join(ROOT, 'tests', 'fixtures');

export const read = (rel) => readFile(path.join(ROOT, rel), 'utf8');

export const LAYERS = [
  'injecsia.reset',
  'injecsia.tokens',
  'injecsia.base',
  'injecsia.elements',
  'injecsia.attributes',
  'injecsia.states',
  'injecsia.layout',
  'injecsia.components',
  'injecsia.animations',
  'injecsia.utilities',
  'injecsia.themes',
];

export const DOCS_PAGES = [
  'index.html',
  'elements.html',
  'attributes.html',
  'animations.html',
  'utilities.html',
  'themes.html',
];

export const REQUIRED_BUNDLES = [
  'injecsia.css',
  'injecsia.min.css',
  'injecsia.core.css',
  'injecsia.core.min.css',
  'injecsia.tokens.css',
  'injecsia.reset.css',
  'injecsia.utilities.css',
  'injecsia.animations.css',
  'injecsia.components.css',
  'injecsia.layers.css',
  'stats.json',
  'package.json',
];

/** Removes strings and comments, then verifies bracket balance. */
export function assertBalanced(css, label) {
  let quote = null;
  const stack = [];
  const pairs = { '}': '{', ')': '(', ']': '[' };

  for (let i = 0; i < css.length; i++) {
    const ch = css[i];

    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = null;
      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }

    if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      assert.notEqual(end, -1, `${label}: unterminated comment`);
      i = end + 1;
      continue;
    }

    if (ch === '{' || ch === '(' || ch === '[') stack.push(ch);
    if (ch === '}' || ch === ')' || ch === ']') {
      assert.equal(stack.pop(), pairs[ch], `${label}: unbalanced ${ch} at ${i}`);
    }
  }

  assert.equal(quote, null, `${label}: unterminated string`);
  assert.deepEqual(stack, [], `${label}: unclosed brackets`);
}
