import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { access } from 'node:fs/promises';
import { launchBrowserSession } from '../helpers/chromium-cdp.mjs';

async function startCustomServer(handler) {
  const srv = createServer(handler);
  await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
  const { port } = srv.address();
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => srv.close(resolve)),
  };
}

test('chromium-cdp goto() validates normal pages, redirects, errors, timeouts, connection drops, and cleanup (AUD-001)', async () => {
  const browser = await launchBrowserSession();
  const tempUserDir = browser.userDataDir;

  // Custom mock HTTP server for 500, 302 redirect, slow timeout, and socket reset
  const faultSrv = await startCustomServer((req, res) => {
    if (req.url === '/err-500') {
      res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<h1>Internal Server Error</h1>');
    } else if (req.url === '/slow') {
      res.writeHead(200, { 'Content-Type': 'text/html', Connection: 'close' });
      res.write('<!doctype html><body><p>Waiting...</p>');
      const slowTimer = setTimeout(() => {
        if (!res.destroyed) res.end('</body>');
      }, 1500);
      res.on('close', () => clearTimeout(slowTimer));
    } else if (req.url === '/drop') {
      req.socket.destroy();
    } else {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<h1>OK</h1>');
    }
  });

  // Obtain an unused closed port for connection-refused test
  const closedSrv = await startCustomServer((_, res) => res.end());
  const closedUrl = closedSrv.baseUrl;
  await closedSrv.close();

  try {
    // 1. Normal page opens with HTTP 200 and verified DOM
    const ok = await browser.page.goto('/docs/index.html');
    assert.equal(ok.status, 200);
    assert.ok(ok.url.endsWith('/docs/index.html'));
    assert.ok(ok.title.includes('!NJECS!A'));

    // 2. Redirect (302 / -> /docs/) succeeds only when expectRedirect: true, rejects otherwise
    await assert.rejects(
      () => browser.page.goto('/'),
      /Unexpected URL path after navigation/
    );
    const redirected = await browser.page.goto('/', { expectRedirect: true });
    assert.equal(redirected.status, 200);
    assert.ok(redirected.url.endsWith('/docs/'));

    // 3. HTTP 404 / page not found rejects cleanly
    await assert.rejects(
      () => browser.page.goto('/docs/non-existent-page-404.html'),
      /HTTP 404/
    );

    // 4. HTTP 500 rejects cleanly
    await assert.rejects(
      () => browser.page.goto(`${faultSrv.baseUrl}/err-500`),
      /HTTP 500/
    );

    // 5. Server unreachable / connection refused rejects cleanly (not chrome-error silent pass)
    await assert.rejects(
      () => browser.page.goto(`${closedUrl}/`),
      /(Navigation failed|net::ERR_CONNECTION_REFUSED|Document request failed)/
    );

    // 6. Invalid / chrome-error URL rejects cleanly
    await assert.rejects(
      () => browser.page.goto('chrome-error://chromewebdata/'),
      /Unsupported or unexpected navigation protocol/
    );
    await assert.rejects(
      () => browser.page.goto('http://[::invalid-url'),
      /Invalid navigation URL/
    );

    // 7. Navigation timeout rejects within deadline
    await assert.rejects(
      () => browser.page.goto(`${faultSrv.baseUrl}/slow`, { timeoutMs: 250 }),
      /Navigation timeout after 250ms/
    );

    // 8. Mid-response socket drop rejects cleanly
    await assert.rejects(
      () => browser.page.goto(`${faultSrv.baseUrl}/drop`),
      /(Navigation failed|Document request failed|net::ERR_)/
    );
  } finally {
    await faultSrv.close();
    await browser.close();
  }

  // 9. Verify temp Chromium profile directory was removed on close (no leak)
  await assert.rejects(() => access(tempUserDir), /ENOENT/);
});
