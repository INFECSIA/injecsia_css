#!/usr/bin/env node
/**
 * INJECSIA package-check — verifies every package.json export, README import
 * specifier, and distribution metadata file resolves on disk.
 */
import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function main() {
  const pkg = JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8'));
  const readme = await readFile(path.join(ROOT, 'README.md'), 'utf8');

  const targets = new Set([pkg.main, pkg.style, ...Object.values(pkg.exports || {})]);
  for (const rel of targets) {
    if (!rel || typeof rel !== 'string') continue;
    await access(path.resolve(ROOT, rel));
  }

  // Verify every `import "injecsia..."` example documented in README.md exists in package.json exports
  const readmeImports = [...readme.matchAll(/import\s+["'](injecsia(?:\/[^"']+)?)["']/g)].map(
    (m) => m[1]
  );
  for (const spec of readmeImports) {
    const subpath = spec === 'injecsia' ? '.' : `./${spec.slice('injecsia/'.length)}`;
    const mapped = pkg.exports?.[subpath];
    if (!mapped) {
      throw new Error(`README import "${spec}" is missing from package.json exports["${subpath}"]`);
    }
    await access(path.resolve(ROOT, mapped));
  }

  for (const file of pkg.files || []) {
    await access(path.resolve(ROOT, file));
  }

  await access(path.join(ROOT, 'dist', 'package.json'));
  console.log(
    `Verified ${targets.size} package exports, ${readmeImports.length} README import paths, and ${(pkg.files || []).length} published file entries.`
  );
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
