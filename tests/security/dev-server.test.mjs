import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, symlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  ROOT,
  createDevServer,
  ensureBuild,
  resolveBindHost,
} from '../../scripts/dev-server.mjs';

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

test('dev-server blocks sibling-prefix path traversal, parent traversal, dotfiles, and internal dirs', async () => {
  const tmpParent = await mkdtemp(path.join(os.tmpdir(), 'injecsia-sec-'));
  const appRoot = path.join(tmpParent, 'injecsia_css');
  const evilSibling = path.join(tmpParent, 'injecsia_css-evil');

  await mkdir(path.join(appRoot, 'docs'), { recursive: true });
  await mkdir(path.join(appRoot, 'scripts'), { recursive: true });
  await mkdir(path.join(appRoot, '.git'), { recursive: true });
  await mkdir(evilSibling, { recursive: true });

  await writeFile(path.join(appRoot, 'docs', 'index.html'), '<h1>OK</h1>');
  await writeFile(path.join(appRoot, 'scripts', 'secret.mjs'), 'export const x = 1;');
  await writeFile(path.join(appRoot, '.git', 'config'), '[core]');
  await writeFile(path.join(evilSibling, 'probe.txt'), 'LEAKED');

  const srv = await startTestServer(appRoot);
  try {
    // SEC-001: sibling directory prefix bypass
    const siblingRes = await fetch(`${srv.baseUrl}/..%2finjecsia_css-evil/probe.txt`);
    assert.equal(siblingRes.status, 403);

    // Parent traversal
    const parentRes = await fetch(`${srv.baseUrl}/docs/../../injecsia_css-evil/probe.txt`);
    assert.equal(parentRes.status, 403);

    // Dotfile / hidden directory
    const dotRes = await fetch(`${srv.baseUrl}/.git/config`);
    assert.equal(dotRes.status, 403);

    // Internal non-public directory
    const internalRes = await fetch(`${srv.baseUrl}/scripts/secret.mjs`);
    assert.equal(internalRes.status, 403);

    // Null-byte / malformed encoding
    const badRes = await fetch(`${srv.baseUrl}/docs/%E0%A4%A`);
    assert.equal(badRes.status, 400);

    // Valid public file + security headers
    const okRes = await fetch(`${srv.baseUrl}/docs/`);
    assert.equal(okRes.status, 200);
    assert.equal(okRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(okRes.headers.get('x-frame-options'), 'SAMEORIGIN');
    assert.ok(okRes.headers.get('content-security-policy'));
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
    const postRes = await fetch(`${srv.baseUrl}/docs/`, { method: 'POST' });
    assert.equal(postRes.status, 405);
    assert.equal(postRes.headers.get('allow'), 'GET, HEAD');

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

test('ensureBuild succeeds cleanly when dist/ is present', async () => {
  const rebuilt = await ensureBuild(ROOT);
  assert.equal(typeof rebuilt, 'boolean');
});
