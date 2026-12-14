#!/usr/bin/env node
/**
 * INJECSIA validate — verifies source CSS balance, @import resolution, and JSON configs.
 */
import { access, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');

async function walkCss(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkCss(full)));
    } else if (entry.name.endsWith('.css')) {
      files.push(full);
    }
  }
  return files;
}

function checkBalance(css, rel) {
  let quote = null;
  const stack = [];
  const pairs = { '}': '{', ')': '(', ']': '[' };

  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      if (end === -1) throw new Error(`${rel}: unterminated comment`);
      i = end + 1;
      continue;
    }
    if (ch === '{' || ch === '(' || ch === '[') stack.push(ch);
    if (ch === '}' || ch === ')' || ch === ']') {
      if (stack.pop() !== pairs[ch]) {
        throw new Error(`${rel}: unbalanced ${ch} at offset ${i}`);
      }
    }
  }

  if (quote !== null) throw new Error(`${rel}: unterminated string`);
  if (stack.length > 0) throw new Error(`${rel}: unclosed brackets (${stack.join('')})`);
}

async function main() {
  const cssFiles = await walkCss(SRC);
  for (const file of cssFiles) {
    const rel = path.relative(ROOT, file);
    const content = await readFile(file, 'utf8');
    checkBalance(content, rel);

    const imports = content.matchAll(/@import\s+url\(["']([^"']+)["']\)/g);
    for (const [, target] of imports) {
      const resolved = path.resolve(path.dirname(file), target);
      await access(resolved).catch(() => {
        throw new Error(`${rel}: broken @import ${target}`);
      });
    }
  }

  const jsonConfigs = [
    'package.json',
    'metadata.json',
    '.prettierrc.json',
    '.stylelintrc.json',
    '.vscode/extensions.json',
    '.vscode/settings.json',
  ];
  for (const rel of jsonConfigs) {
    const raw = await readFile(path.join(ROOT, rel), 'utf8');
    JSON.parse(raw);
  }

  console.log(`Validated ${cssFiles.length} CSS source files and ${jsonConfigs.length} JSON config files.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
