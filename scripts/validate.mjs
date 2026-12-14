#!/usr/bin/env node
/**
 * INJECSIA validate — verifies source CSS structural AST syntax, custom-property
 * and class naming patterns, @import resolution, and JSON configs.
 */
import { access, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeCss, validateStructure } from '../build/analyzers/css-analyzer.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');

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

async function main() {
  const cssFiles = await walkCss(SRC);
  for (const file of cssFiles) {
    const rel = path.relative(ROOT, file);
    const content = await readFile(file, 'utf8');
    validateStructure(content, rel);

    const imports = content.matchAll(/@import\s+url\(["']([^"']+)["']\)/g);
    for (const [, target] of imports) {
      const resolved = path.resolve(path.dirname(file), target);
      await access(resolved).catch(() => {
        throw new Error(`${rel}: broken @import ${target}`);
      });
    }
  }

  // Validate assembled distribution bundle with the CSS Quality Analyzer if built
  const fullDistPath = path.join(DIST, 'injecsia.css');
  try {
    const fullCss = await readFile(fullDistPath, 'utf8');
    const report = analyzeCss(fullCss, { label: 'dist/injecsia.css' });
    if (report.duplicateDeclarations.length > 0) {
      const first = report.duplicateDeclarations[0];
      throw new Error(`Duplicate declaration: ${first.selector} -> ${first.property}`);
    }
    if (report.collidingRules.length > 0) {
      const first = report.collidingRules[0];
      throw new Error(`Colliding selector property: ${first.selector} -> ${first.property}`);
    }
    if (report.tokens.cycles.length > 0) {
      throw new Error(`Circular token dependency detected: ${report.tokens.cycles[0].join(' -> ')}`);
    }
    if (report.tokens.undefinedRequiredTokens.length > 0) {
      throw new Error(
        `Undefined custom properties without fallback: ${report.tokens.undefinedRequiredTokens.join(', ')}`
      );
    }
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }

  const jsonConfigs = [
    'package.json',
    'metadata.json',
    'docs/config/navigation.json',
    '.prettierrc.json',
    '.stylelintrc.json',
    '.vscode/extensions.json',
    '.vscode/settings.json',
  ];
  for (const rel of jsonConfigs) {
    const raw = await readFile(path.join(ROOT, rel), 'utf8');
    JSON.parse(raw);
  }

  console.log(
    `Validated ${cssFiles.length} CSS source files, AST quality checks, and ${jsonConfigs.length} JSON config files.`
  );
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
