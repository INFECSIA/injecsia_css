/**
 * Zero-dependency Headless Chromium CDP test helper for INJECSIA.
 *
 * Uses Node 22 built-in WebSocket + http + child_process + the hardened
 * local dev-server to drive real Chromium rendering, DOM inspection,
 * keyboard events, media emulation, computed style checks, and screenshots.
 */
import { spawn } from 'node:child_process';
import { access, mkdtemp, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createDevServer } from '../../scripts/dev-server.mjs';

const KEY_CODES = {
  Tab: 9,
  Enter: 13,
  Escape: 27,
  Space: 32,
  End: 35,
  Home: 36,
  ArrowLeft: 37,
  ArrowUp: 38,
  ArrowRight: 39,
  ArrowDown: 40,
};

/** Find a local Chromium or Chrome executable without hardcoding platform paths. */
export async function findChromiumBinary() {
  const candidates = [];
  if (process.env.CHROME_PATH) candidates.push(process.env.CHROME_PATH);
  if (process.env.CHROMIUM_PATH) candidates.push(process.env.CHROMIUM_PATH);

  const pwBase = process.env.PLAYWRIGHT_BROWSERS_PATH || '/ms-playwright';
  try {
    const entries = await readdir(pwBase, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      if (entry.name.startsWith('chromium_headless_shell')) {
        candidates.push(
          path.join(pwBase, entry.name, 'chrome-headless-shell-linux64', 'chrome-headless-shell')
        );
      } else if (entry.name.startsWith('chromium-')) {
        candidates.push(path.join(pwBase, entry.name, 'chrome-linux64', 'chrome'));
        candidates.push(path.join(pwBase, entry.name, 'chrome-linux', 'chrome'));
      }
    }
  } catch {
    // Playwright browser cache directory may not exist locally
  }

  candidates.push(
    '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome'
  );

  for (const bin of candidates) {
    try {
      await access(bin);
      return bin;
    } catch {
      // try next candidate
    }
  }
  return null;
}

class CdpSession {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();

    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id) {
        const entry = this.pending.get(msg.id);
        if (entry) {
          clearTimeout(entry.timer);
          this.pending.delete(msg.id);
          if (msg.error) {
            entry.reject(new Error(`CDP ${entry.method}: ${msg.error.message}`));
          } else {
            entry.resolve(msg.result);
          }
        }
        return;
      }
      if (msg.method) {
        const set = this.listeners.get(msg.method);
        if (set) {
          for (const handler of set) handler(msg.params || {}, msg.sessionId);
        }
      }
    });

    ws.addEventListener('close', () => {
      for (const entry of this.pending.values()) {
        clearTimeout(entry.timer);
        entry.reject(new Error(`CDP connection closed before ${entry.method} completed`));
      }
      this.pending.clear();
    });
  }

  on(method, handler) {
    if (!this.listeners.has(method)) this.listeners.set(method, new Set());
    this.listeners.get(method).add(handler);
    return () => this.listeners.get(method)?.delete(handler);
  }

  send(method, params = {}, sessionId = undefined, timeoutMs = 15000) {
    return new Promise((resolve, reject) => {
      const id = this.nextId++;
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout after ${timeoutMs}ms: ${method}`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer, method });
      const payload = { id, method, params };
      if (sessionId) payload.sessionId = sessionId;
      this.ws.send(JSON.stringify(payload));
    });
  }

  close() {
    for (const entry of this.pending.values()) {
      clearTimeout(entry.timer);
    }
    this.pending.clear();
    try {
      this.ws.close();
    } catch {
      // ignore close errors
    }
  }
}

/** Launch a local dev server + Chromium CDP browser session for real browser tests. */
export async function launchBrowserSession() {
  const binary = await findChromiumBinary();
  if (!binary) {
    throw new Error('Chromium executable not found (set CHROME_PATH or install Playwright Chromium)');
  }

  const server = createDevServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.removeListener('error', reject);
      resolve();
    });
  });
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  const userDataDir = await mkdtemp(path.join(os.tmpdir(), 'injecsia-chrome-'));
  const proc = spawn(
    binary,
    [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--disable-background-networking',
      '--disable-default-apps',
      '--no-first-run',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] }
  );

  const wsEndpoint = await new Promise((resolve, reject) => {
    let stderr = '';
    const timer = setTimeout(() => {
      reject(new Error(`Timed out waiting for Chromium DevTools endpoint. Stderr:\n${stderr}`));
    }, 15000);

    const onData = (chunk) => {
      stderr += chunk.toString();
      const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timer);
        proc.stderr.off('data', onData);
        resolve(match[1]);
      }
    };
    proc.stderr.on('data', onData);
    proc.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chromium exited early (${code}). Stderr:\n${stderr}`));
    });
  });

  const ws = new WebSocket(wsEndpoint);
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('WebSocket handshake timeout')), 10000);
    ws.addEventListener(
      'open',
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true }
    );
    ws.addEventListener(
      'error',
      (err) => {
        clearTimeout(timer);
        reject(new Error(`WebSocket error: ${err.message || 'unknown'}`));
      },
      { once: true }
    );
  });

  const cdp = new CdpSession(ws);
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.send('Target.attachToTarget', {
    targetId,
    flatten: true,
  });

  await cdp.send('Page.enable', {}, sessionId);
  await cdp.send('Runtime.enable', {}, sessionId);
  await cdp.send('Network.enable', {}, sessionId);
  await cdp.send(
    'Emulation.setDeviceMetricsOverride',
    { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false },
    sessionId
  );

  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  cdp.on('Runtime.consoleAPICalled', (params, sid) => {
    if (sid !== sessionId) return;
    if (params.type === 'error') {
      const text = (params.args || []).map((a) => a.value ?? a.description ?? '').join(' ');
      consoleErrors.push(text);
    }
  });

  cdp.on('Runtime.exceptionThrown', (params, sid) => {
    if (sid !== sessionId) return;
    pageErrors.push(params.exceptionDetails?.text || 'Uncaught exception');
  });

  cdp.on('Network.responseReceived', (params, sid) => {
    if (sid !== sessionId) return;
    if (params.response.url.startsWith(baseUrl) && params.response.status >= 400) {
      failedRequests.push(`${params.response.status} ${params.response.url}`);
    }
  });

  const page = {
    baseUrl,
    consoleErrors,
    pageErrors,
    failedRequests,
    clearErrors() {
      consoleErrors.length = 0;
      pageErrors.length = 0;
      failedRequests.length = 0;
    },
    async goto(relPath) {
      const url = relPath.startsWith('http') ? relPath : `${baseUrl}${relPath.startsWith('/') ? '' : '/'}${relPath}`;
      const loaded = new Promise((resolve) => {
        let off = null;
        const timer = setTimeout(() => {
          off?.();
          resolve();
        }, 12000);
        off = cdp.on('Page.loadEventFired', (_, sid) => {
          if (sid !== sessionId) return;
          clearTimeout(timer);
          off();
          resolve();
        });
      });

      await cdp.send('Page.navigate', { url }, sessionId);
      await loaded;
      // Wait 2 animation frames so defer scripts (demo.js) and initial layout settle
      await page.evaluate(
        `new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))`
      );
    },
    async evaluate(expressionOrFn, ...args) {
      const expr =
        typeof expressionOrFn === 'function'
          ? `(${expressionOrFn.toString()})(...${JSON.stringify(args)})`
          : expressionOrFn;
      const res = await cdp.send(
        'Runtime.evaluate',
        {
          expression: expr,
          returnByValue: true,
          awaitPromise: true,
        },
        sessionId
      );
      if (res.exceptionDetails) {
        const desc =
          res.exceptionDetails.exception?.description ||
          res.exceptionDetails.text ||
          'Runtime evaluation failed';
        throw new Error(desc);
      }
      return res.result?.value;
    },
    async setViewport({ width, height, deviceScaleFactor = 1, mobile = false }) {
      await cdp.send(
        'Emulation.setDeviceMetricsOverride',
        { width, height, deviceScaleFactor, mobile },
        sessionId
      );
      await page.evaluate(
        `new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))`
      );
    },
    async emulateMedia(features) {
      await cdp.send('Emulation.setEmulatedMedia', { features }, sessionId);
      await page.evaluate(
        `new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))`
      );
    },
    async pressKey(key, modifiers = 0) {
      const code = KEY_CODES[key] || key.charCodeAt(0);
      await cdp.send(
        'Input.dispatchKeyEvent',
        {
          type: 'rawKeyDown',
          key,
          code: key.length === 1 ? `Key${key.toUpperCase()}` : key,
          windowsVirtualKeyCode: code,
          nativeVirtualKeyCode: code,
          modifiers,
        },
        sessionId
      );
      await cdp.send(
        'Input.dispatchKeyEvent',
        {
          type: 'keyUp',
          key,
          code: key.length === 1 ? `Key${key.toUpperCase()}` : key,
          windowsVirtualKeyCode: code,
          nativeVirtualKeyCode: code,
          modifiers,
        },
        sessionId
      );
      await page.evaluate(
        `new Promise((resolve) => requestAnimationFrame(() => resolve()))`
      );
    },
    async click(selector) {
      const ok = await page.evaluate((sel) => {
        const el = document.querySelector(sel);
        if (!el) return false;
        el.scrollIntoView({ block: 'center', inline: 'center' });
        el.click();
        return true;
      }, selector);
      if (!ok) throw new Error(`Element not found for click: ${selector}`);
      await page.evaluate(
        `new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))`
      );
    },
    async screenshotPng({ fullPage = false } = {}) {
      let clip;
      if (fullPage) {
        const metrics = await cdp.send('Page.getLayoutMetrics', {}, sessionId);
        const contentSize = metrics.cssContentSize || metrics.contentSize;
        clip = {
          x: 0,
          y: 0,
          width: Math.ceil(contentSize.width),
          height: Math.ceil(contentSize.height),
          scale: 1,
        };
      }
      const { data } = await cdp.send(
        'Page.captureScreenshot',
        {
          format: 'png',
          fromSurface: true,
          ...(clip ? { clip, captureBeyondViewport: true } : {}),
        },
        sessionId
      );
      return Buffer.from(data, 'base64');
    },
  };

  async function close() {
    try {
      await cdp.send('Browser.close').catch(() => {});
    } finally {
      cdp.close();
      if (proc.exitCode === null) {
        await new Promise((resolve) => {
          const timer = setTimeout(() => {
            try {
              proc.kill('SIGKILL');
            } catch {
              // ignore
            }
            resolve();
          }, 1500);
          proc.once('exit', () => {
            clearTimeout(timer);
            resolve();
          });
        });
      }
      await new Promise((resolve) => server.close(resolve));
      await rm(userDataDir, { recursive: true, force: true }).catch(() => {});
    }
  }

  return { page, baseUrl, close };
}
