#!/usr/bin/env node
/**
 * INJECSIA release — runs full pre-release verification pipeline.
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function run(cmd, args) {
  execFileSync(cmd, args, { cwd: ROOT, stdio: 'inherit' });
}

run('node', ['build/index.mjs']);
run('node', ['scripts/validate.mjs']);
run('node', ['scripts/audit.mjs']);
run('node', ['scripts/package-check.mjs']);
run('npm', ['test']);
console.log('Release verification completed successfully.');
