#!/usr/bin/env node
/**
 * Hardened zero-dependency static server for INJECSIA documentation and examples.
 * Usage: node scripts/dev-server.mjs [--port 3000] [--host 127.0.0.1]
 */
import { createServer } from 'node:http';
import { constants as fsConstants } from 'node:fs';
import { access, open, readdir, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runBuild } from '../build/index.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const PUBLIC_ROOT_DIRS = new Set(['docs', 'dist', 'examples', 'src']);
const PUBLIC_ROOT_FILES = new Set(['README.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'LICENSE']);
const ALLOWED_METHODS = new Set(['GET', 'HEAD']);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

// Strict CSP: zero 'unsafe-inline' in script-src; restricts object/base/frame-ancestors
export const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:",
  'Cache-Control': 'no-store',
};

export function resolveBindHost(argv = process.argv.slice(2), env = process.env) {
  const hostFlag = argv.indexOf('--host');
  if (hostFlag !== -1 && argv[hostFlag + 1]) return argv[hostFlag + 1];
  if (env.HOST) return env.HOST;
  if (env.APPLET_ID || env.K_SERVICE) return '0.0.0.0';
  return '127.0.0.1';
}

export function resolveBindPort(argv = process.argv.slice(2), env = process.env) {
  const portFlag = argv.indexOf('--port');
  if (portFlag !== -1 && argv[portFlag + 1]) return Number(portFlag + 1);
  return Number(env.PORT) || 3000;
}

function isInsideRoot(rootDir, targetPath) {
  const rel = path.relative(rootDir, targetPath);
  return rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel);
}

function isAllowedPublicPath(relPath) {
  const normalized = relPath.split(path.sep).filter(Boolean);
  if (normalized.length === 0) return false;
  if (normalized.some((segment) => segment.startsWith('.'))) return false;

  const [top] = normalized;
  if (normalized.length === 1) return PUBLIC_ROOT_FILES.has(top);
  return PUBLIC_ROOT_DIRS.has(top);
}

/**
 * Safely resolves and reads an incoming HTTP URL pathname against `rootDir`, enforcing:
 * - valid URI decoding, null-byte & backslash rejection (400)
 * - canonical `path.relative` root containment (403)
 * - public allowlist & dotfile blocking (403)
 * - symlink escape prevention via `realpath` + O_NOFOLLOW file descriptor read (403)
 */
export async function resolveAndReadSafeFile(rawPathname, rootDir = ROOT, { readBody = true } = {}) {
  if (rawPathname.includes('\0')) {
    return { status: 400, error: 'Bad Request' };
  }

  let pathname;
  try {
    pathname = decodeURIComponent(rawPathname);
  } catch {
    return { status: 400, error: 'Bad Request' };
  }

  // Reject null bytes, backslashes, or double-encoded traversal markers
  if (pathname.includes('\0') || pathname.includes('\\')) {
    return { status: 400, error: 'Bad Request' };
  }

  if (pathname === '/') {
    return { status: 302, redirect: '/docs/' };
  }

  if (pathname.endsWith('/')) pathname += 'index.html';

  const resolvedRoot = path.resolve(rootDir);
  const candidate = path.resolve(resolvedRoot, `.${pathname}`);

  if (!isInsideRoot(resolvedRoot, candidate)) {
    return { status: 403, error: 'Forbidden' };
  }

  const rel = path.relative(resolvedRoot, candidate);
  if (!isAllowedPublicPath(rel)) {
    return { status: 403, error: 'Forbidden' };
  }

  let realRoot;
  let realCandidate;
  try {
    realRoot = await realpath(resolvedRoot);
    realCandidate = await realpath(candidate);
  } catch {
    return { status: 404, error: 'Not found' };
  }

  if (!isInsideRoot(realRoot, realCandidate)) {
    return { status: 403, error: 'Forbidden' };
  }

  // Eliminate TOCTOU window by opening resolved target with O_NOFOLLOW and reading from the same fd
  const flags = fsConstants.O_RDONLY | (fsConstants.O_NOFOLLOW || 0);
  let handle;
  try {
    handle = await open(realCandidate, flags);
  } catch (err) {
    if (err.code === 'ELOOP') return { status: 403, error: 'Forbidden' };
    return { status: 404, error: 'Not found' };
  }

  try {
    const info = await handle.stat();
    if (!info.isFile()) {
      return { status: 404, error: 'Not found' };
    }
    const contentType = MIME[path.extname(realCandidate)] ?? 'application/octet-stream';
    const body = readBody ? await handle.readFile() : Buffer.alloc(0);
    return {
      status: 200,
      file: realCandidate,
      contentType,
      size: info.size,
      body,
    };
  } finally {
    await handle.close();
  }
}

async function latestMtimeMs(targetPath) {
  let info;
  try {
    info = await stat(targetPath);
  } catch {
    return 0;
  }
  if (!info.isDirectory()) return info.mtimeMs;

  let latest = info.mtimeMs;
  const entries = await readdir(targetPath, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(targetPath, entry.name);
    if (entry.isDirectory()) {
      latest = Math.max(latest, await latestMtimeMs(full));
    } else {
      const fInfo = await stat(full);
      latest = Math.max(latest, fInfo.mtimeMs);
    }
  }
  return latest;
}

/**
 * Ensures dist/ and generated doc assets exist and are fresher than ALL build inputs:
 * src/, generators/, build/, and package.json (metadata & exports).
 */
export async function ensureBuild(rootDir = ROOT, { runBuildFn = runBuild } = {}) {
  const requiredOutputs = [
    path.join(rootDir, 'dist', 'injecsia.css'),
    path.join(rootDir, 'dist', 'injecsia.min.css'),
    path.join(rootDir, 'dist', 'injecsia.core.css'),
    path.join(rootDir, 'dist', 'stats.json'),
    path.join(rootDir, 'dist', 'quality-report.json'),
    path.join(rootDir, 'docs', 'assets', 'animations.generated.js'),
  ];

  let needsBuild = false;
  let distMtime = Infinity;

  for (const file of requiredOutputs) {
    try {
      await access(file);
      const info = await stat(file);
      distMtime = Math.min(distMtime, info.mtimeMs);
    } catch {
      needsBuild = true;
      break;
    }
  }

  if (!needsBuild) {
    const inputPaths = [
      path.join(rootDir, 'src'),
      path.join(rootDir, 'generators'),
      path.join(rootDir, 'build'),
      path.join(rootDir, 'package.json'),
    ];
    const mtimes = await Promise.all(inputPaths.map((p) => latestMtimeMs(p)));
    const latestInput = Math.max(...mtimes);
    if (latestInput > distMtime) {
      needsBuild = true;
    }
  }

  if (needsBuild) {
    await runBuildFn();
  }
  return needsBuild;
}

export function createDevServer(rootDir = ROOT) {
  return createServer(async (request, response) => {
    const method = (request.method || 'GET').toUpperCase();
    if (!ALLOWED_METHODS.has(method)) {
      response.writeHead(405, {
        ...SECURITY_HEADERS,
        Allow: 'GET, HEAD',
        'Content-Type': 'text/plain; charset=utf-8',
      });
      response.end('Method Not Allowed');
      return;
    }

    let url;
    try {
      url = new URL(request.url ?? '/', 'http://localhost');
    } catch {
      response.writeHead(400, {
        ...SECURITY_HEADERS,
        'Content-Type': 'text/plain; charset=utf-8',
      });
      response.end('Bad Request');
      return;
    }

    const resolved = await resolveAndReadSafeFile(url.pathname, rootDir, {
      readBody: method !== 'HEAD',
    });

    if (resolved.redirect) {
      response.writeHead(resolved.status, {
        ...SECURITY_HEADERS,
        Location: resolved.redirect,
      });
      response.end();
      return;
    }

    if (resolved.status !== 200) {
      response.writeHead(resolved.status, {
        ...SECURITY_HEADERS,
        'Content-Type': 'text/plain; charset=utf-8',
      });
      response.end(resolved.error);
      return;
    }

    response.writeHead(200, {
      ...SECURITY_HEADERS,
      'Content-Type': resolved.contentType,
      'Content-Length': resolved.size,
    });
    if (method === 'HEAD') {
      response.end();
    } else {
      response.end(resolved.body);
    }
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const PORT = resolveBindPort();
  const HOST = resolveBindHost();

  ensureBuild(ROOT)
    .then((rebuilt) => {
      if (rebuilt) console.log('INJECSIA build updated before starting dev server.');
      const server = createDevServer(ROOT);
      server.listen(PORT, HOST, () => {
        console.log(`INJECSIA docs → http://${HOST}:${PORT}/docs/`);
      });
    })
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}
