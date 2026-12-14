#!/usr/bin/env node
/**
 * INJECSIA package-check — verifies every package.json export and entry exists.
 */
import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function main() {
  const pkg = JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8'));

  const targets = new Set([pkg.main, pkg.style, ...Object.values(pkg.exports || {})]);
  for (const rel of targets) {
    if (!rel || typeof rel !== 'string') continue;
    await access(path.resolve(ROOT, rel));
  }

  for (const file of pkg.files || []) {
    await access(path.resolve(ROOT, file));
  }

  await access(path.join(ROOT, 'dist', 'package.json'));
  console.log(`Verified ${targets.size} package exports and ${(pkg.files || []).length} published file entries.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
