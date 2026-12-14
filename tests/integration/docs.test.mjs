import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { DOCS, DOCS_PAGES, read } from '../config/test.config.mjs';

test('docs pages are complete, branded, and have valid local links', async () => {
  for (const page of DOCS_PAGES) {
    const html = await readFile(path.join(DOCS, page), 'utf8');
    assert.ok(html.includes('<html lang="az"'), `${page}: missing lang`);
    assert.ok(html.includes('id="main"'), `${page}: missing main landmark`);
    assert.ok(html.includes('inj-skip-link'), `${page}: missing skip link`);
    assert.ok(html.includes('../dist/injecsia.css'), `${page}: missing framework stylesheet`);
    assert.ok(html.includes('!NJECS!A'), `${page}: brand missing`);
    assert.ok(html.includes('!NFECS!A'), `${page}: author missing`);
    assert.ok(/<title>[^<]*!NJECS!A/.test(html), `${page}: title missing project brand`);
    assert.ok(!/<title>[^<]*!NFECS!A/.test(html), `${page}: title uses author instead of brand`);
    assert.ok(html.includes('<meta name="author" content="!NFECS!A"'), `${page}: author meta missing`);
    assert.ok(html.includes('v1.3.7'), `${page}: version missing`);

    const links = html.matchAll(
      /<(?:a|link|script|img|source|video|audio|iframe|embed|object)\b[^>]*\b(?:href|src)="([^"]+)"/g
    );
    for (const [, link] of links) {
      if (
        link.startsWith('#') ||
        link.startsWith('/') ||
        link.startsWith('http://') ||
        link.startsWith('https://') ||
        link.startsWith('mailto:') ||
        link.startsWith('data:') ||
        link.startsWith('javascript:')
      ) {
        continue;
      }
      const clean = link.split('?')[0].split('#')[0];
      const target = path.resolve(DOCS, clean);
      await access(target).catch(() => {
        assert.fail(`${page}: broken local link ${link}`);
      });
    }
  }
});

test('every inj- class used in docs exists in the bundle', async () => {
  const css = await read('dist/injecsia.css');
  const used = new Set();

  for (const page of DOCS_PAGES) {
    const html = await readFile(path.join(DOCS, page), 'utf8');
    for (const match of html.matchAll(/class="([^"]+)"/g)) {
      for (const token of match[1].split(/\s+/)) {
        if (token.startsWith('inj-')) used.add(token);
      }
    }
  }

  const missing = [...used].filter((token) => {
    const pattern = new RegExp(`\\.${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`);
    return !pattern.test(css);
  });

  assert.deepEqual(missing, [], `missing classes: ${missing.join(', ')}`);
});
