#!/usr/bin/env node
/**
 * INJECSIA clean — removes generated build outputs so a clean rebuild can run.
 */
import { rm, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');

async function main() {
  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });
  await rm(path.join(ROOT, 'docs', 'assets', 'animations.generated.js'), { force: true });
  console.log('Cleaned dist/ and generated doc assets.');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
