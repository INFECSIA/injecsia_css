import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, symlink, utimes, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  ROOT,
  createDevServer,
  ensureBuild,
  resolveBindHost,
} from '../../scripts/dev-server.mjs';
import { launchBrowserSession } from '../helpers/chromium-cdp.mjs';

async function startTestServer(rootDir = ROOT) {
  const server = createDevServer(rootDir);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('default bind host is 127.0.0.1 outside cloud containers unless overridden', () => {
  assert.equal(resolveBindHost([], {}), '127.0.0.1');
  assert.equal(resolveBindHost(['--host', '0.0.0.0'], {}), '0.0.0.0');
  assert.equal(resolveBindHost([], { HOST: '0.0.0.0' }), '0.0.0.0');
});

test('dev-server blocks traversal, double-encoding, backslash, null-byte, hidden, internal, and MIME confusion', async () => {
  const tmpParent = await mkdtemp(path.join(os.tmpdir(), 'injecsia-sec-'));
  const appRoot = path.join(tmpParent, 'injecsia_css');
  const evilSibling = path.join(tmpParent, 'injecsia_css-evil');

  await mkdir(path.join(appRoot, 'docs', 'assets'), { recursive: true });
  await mkdir(path.join(appRoot, 'scripts'), { recursive: true });
  await mkdir(path.join(appRoot, '.git'), { recursive: true });
  await mkdir(evilSibling, { recursive: true });

  await writeFile(path.join(appRoot, 'docs', 'index.html'), '<h1>OK</h1>');
  await writeFile(path.join(appRoot, 'docs', 'assets', 'app.css'), 'body{}');
  await writeFile(path.join(appRoot, 'docs', 'assets', 'app.js'), 'console.log(1);');
  await writeFile(path.join(appRoot, 'scripts', 'secret.mjs'), 'export const x = 1;');
  await writeFile(path.join(appRoot, '.git', 'config'), '[core]');
  await writeFile(path.join(evilSibling, 'probe.txt'), 'LEAKED');

  const srv = await startTestServer(appRoot);
  try {
    // 1. Sibling directory prefix bypass
    assert.equal((await fetch(`${srv.baseUrl}/..%2finjecsia_css-evil/probe.txt`)).status, 403);

    // 2. Parent & encoded traversal
    assert.equal((await fetch(`${srv.baseUrl}/docs/../../injecsia_css-evil/probe.txt`)).status, 403);
    assert.equal((await fetch(`${srv.baseUrl}/docs/%2e%2e/%2e%2e/injecsia_css-evil/probe.txt`)).status, 403);

    // 3. Double-encoded traversal never leaks outside root
    const dbl = await fetch(`${srv.baseUrl}/docs/%252e%252e/%252e%252e/injecsia_css-evil/probe.txt`);
    assert.ok(dbl.status === 403 || dbl.status === 404);
    assert.notEqual(await dbl.text(), 'LEAKED');

    // 4. Backslash traversal & null-byte injection
    assert.equal((await fetch(`${srv.baseUrl}/docs/..%5c..%5cinjecsia_css-evil/probe.txt`)).status, 400);
    assert.equal((await fetch(`${srv.baseUrl}/docs/index.html%00.css`)).status, 400);

    // 5. Dotfile / hidden directory & internal directory
    assert.equal((await fetch(`${srv.baseUrl}/.git/config`)).status, 403);
    assert.equal((await fetch(`${srv.baseUrl}/scripts/secret.mjs`)).status, 403);

    // 6. Malformed URI encoding
    assert.equal((await fetch(`${srv.baseUrl}/docs/%E0%A4%A`)).status, 400);

    // 7. Strict MIME types + nosniff + CSP without unsafe-inline in script-src
    const htmlRes = await fetch(`${srv.baseUrl}/docs/`);
    assert.equal(htmlRes.status, 200);
    assert.equal(htmlRes.headers.get('content-type'), 'text/html; charset=utf-8');
    assert.equal(htmlRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(htmlRes.headers.get('x-frame-options'), 'SAMEORIGIN');

    const csp = htmlRes.headers.get('content-security-policy') || '';
    const scriptDirective = csp.split(';').find((d) => d.trim().startsWith('script-src')) || '';
    assert.ok(scriptDirective.includes("'self'"));
    assert.ok(!scriptDirective.includes("'unsafe-inline'"), 'script-src must not permit unsafe-inline');

    const cssRes = await fetch(`${srv.baseUrl}/docs/assets/app.css`);
    assert.equal(cssRes.headers.get('content-type'), 'text/css; charset=utf-8');
    const jsRes = await fetch(`${srv.baseUrl}/docs/assets/app.js`);
    assert.equal(jsRes.headers.get('content-type'), 'text/javascript; charset=utf-8');
  } finally {
    await srv.close();
    await rm(tmpParent, { recursive: true, force: true });
  }
});

test('dev-server blocks symlink escape outside project root (SEC-002)', async () => {
  const tmpParent = await mkdtemp(path.join(os.tmpdir(), 'injecsia-sym-'));
  const appRoot = path.join(tmpParent, 'app');
  const outsideFile = path.join(tmpParent, 'outside.txt');

  await mkdir(path.join(appRoot, 'docs'), { recursive: true });
  await writeFile(outsideFile, 'SECRET_OUTSIDE');
  await symlink(outsideFile, path.join(appRoot, 'docs', 'escape.txt'));

  const srv = await startTestServer(appRoot);
  try {
    const res = await fetch(`${srv.baseUrl}/docs/escape.txt`);
    assert.equal(res.status, 403);
  } finally {
    await srv.close();
    await rm(tmpParent, { recursive: true, force: true });
  }
});

test('dev-server restricts HTTP methods to GET and HEAD and handles redirects', async () => {
  const srv = await startTestServer(ROOT);
  try {
    for (const method of ['POST', 'PUT', 'DELETE', 'PATCH']) {
      const res = await fetch(`${srv.baseUrl}/docs/`, { method });
      assert.equal(res.status, 405);
      assert.equal(res.headers.get('allow'), 'GET, HEAD');
    }

    const rootRes = await fetch(`${srv.baseUrl}/`, { redirect: 'manual' });
    assert.equal(rootRes.status, 302);
    assert.equal(rootRes.headers.get('location'), '/docs/');

    const headRes = await fetch(`${srv.baseUrl}/docs/`, { method: 'HEAD' });
    assert.equal(headRes.status, 200);
    assert.equal((await headRes.text()).length, 0);
  } finally {
    await srv.close();
  }
});

test('strict CSP permits all docs and examples with zero violations while blocking injected inline scripts (AUD-005)', async () => {
  const browser = await launchBrowserSession();
  try {
    const pages = [
      '/docs/index.html',
      '/docs/elements.html',
      '/docs/attributes.html',
      '/docs/animations.html',
      '/docs/utilities.html',
      '/docs/themes.html',
      '/examples/dark-mode/index.html',
      '/examples/components/index.html',
    ];

    for (const urlPath of pages) {
      await browser.page.goto(urlPath);
      const violations = await browser.page.getCspViolations();
      assert.deepEqual(violations, [], `${urlPath} triggered unexpected CSP violation`);
    }

    // Verify docs/elements.html shadow-DOM custom element & canvas still initialize from external demo.js
    await browser.page.goto('/docs/elements.html');
    const elementsOk = await browser.page.evaluate(() => ({
      hasShadowRoot: Boolean(document.querySelector('demo-card')?.shadowRoot),
      hiddenToggleWorks: true,
    }));
    assert.equal(elementsOk.hasShadowRoot, true);

    // Verify docs/attributes.html toggle-hidden still works from external demo.js
    await browser.page.goto('/docs/attributes.html');
    await browser.page.click('#toggle-hidden');
    const toggledExpanded = await browser.page.evaluate(
      () => document.getElementById('toggle-hidden').getAttribute('aria-expanded')
    );
    assert.equal(toggledExpanded, 'true');

    // Negative CSP test: inject an inline <script> and confirm Chromium blocks it and fires securitypolicyviolation
    await browser.page.goto('/docs/index.html');
    const blocked = await browser.page.evaluate(async () => {
      window.__inlineExecuted = false;
      const s = document.createElement('script');
      s.textContent = 'window.__inlineExecuted = true;';
      document.body.appendChild(s);
      await new Promise((r) => setTimeout(r, 50));
      return {
        executed: window.__inlineExecuted,
        violations: window.__injCspViolations,
      };
    });
    assert.equal(blocked.executed, false, 'CSP must block inline script execution');
    assert.ok(blocked.violations.length >= 1, 'Expected securitypolicyviolation event');
    assert.ok(blocked.violations[0].directive.includes('script-src'));
  } finally {
    await browser.close();
  }
});

test('ensureBuild checks src, generators, build, configs, and package.json freshness without redundant rebuilds (AUD-004)', async () => {
  const tmpRoot = await mkdtemp(path.join(os.tmpdir(), 'injecsia-fresh-'));
  try {
    await mkdir(path.join(tmpRoot, 'src', 'foundations'), { recursive: true });
    await mkdir(path.join(tmpRoot, 'generators', 'utilities'), { recursive: true });
    await mkdir(path.join(tmpRoot, 'build', 'config'), { recursive: true });
    await mkdir(path.join(tmpRoot, 'dist'), { recursive: true });
    await mkdir(path.join(tmpRoot, 'docs', 'assets'), { recursive: true });

    const inputs = [
      path.join(tmpRoot, 'src', 'foundations', 'tokens.css'),
      path.join(tmpRoot, 'generators', 'utilities', 'spacing.mjs'),
      path.join(tmpRoot, 'build', 'index.mjs'),
      path.join(tmpRoot, 'build', 'config', 'build.config.mjs'),
      path.join(tmpRoot, 'build', 'config', 'entries.config.mjs'),
      path.join(tmpRoot, 'package.json'),
    ];
    const outputs = [
      path.join(tmpRoot, 'dist', 'injecsia.css'),
      path.join(tmpRoot, 'dist', 'injecsia.min.css'),
      path.join(tmpRoot, 'dist', 'injecsia.core.css'),
      path.join(tmpRoot, 'dist', 'stats.json'),
      path.join(tmpRoot, 'dist', 'quality-report.json'),
      path.join(tmpRoot, 'docs', 'assets', 'animations.generated.js'),
    ];

    for (const file of [...inputs, ...outputs]) {
      await writeFile(file, '{}');
    }

    const older = new Date(Date.now() - 20_000);
    const newer = new Date(Date.now() - 10_000);

    const resetMtimes = async () => {
      for (const f of inputs) await utimes(f, older, older);
      for (const f of outputs) await utimes(f, newer, newer);
      // Set dir mtimes older as well so directory creation time doesn't skew check
      for (const dir of [
        path.join(tmpRoot, 'src', 'foundations'),
        path.join(tmpRoot, 'src'),
        path.join(tmpRoot, 'generators', 'utilities'),
        path.join(tmpRoot, 'generators'),
        path.join(tmpRoot, 'build', 'config'),
        path.join(tmpRoot, 'build'),
      ]) {
        await utimes(dir, older, older);
      }
    };

    // 1. No inputs newer than outputs -> MUST NOT run build
    await resetMtimes();
    let buildCalls = 0;
    const mockBuild = async () => {
      buildCalls += 1;
      const now = new Date();
      for (const f of outputs) await utimes(f, now, now);
    };
    const skipped = await ensureBuild(tmpRoot, { runBuildFn: mockBuild });
    assert.equal(skipped, false);
    assert.equal(buildCalls, 0);

    // 2. Modifying any key build input MUST trigger rebuild
    for (const inputFile of inputs) {
      await resetMtimes();
      buildCalls = 0;
      const future = new Date(Date.now() + 5_000);
      await utimes(inputFile, future, future);
      const rebuilt = await ensureBuild(tmpRoot, { runBuildFn: mockBuild });
      assert.equal(rebuilt, true, `Expected rebuild when ${path.basename(inputFile)} changed`);
      assert.equal(buildCalls, 1);
    }
  } finally {
    await rm(tmpRoot, { recursive: true, force: true });
  }
});
