import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SRC = path.join(ROOT, 'src');
export const DIST = path.join(ROOT, 'dist');
export const DOCS = path.join(ROOT, 'docs');

const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const releaseMeta = pkg.injecsia || {};

export const META = {
  name: pkg.name,
  displayName: releaseMeta.displayName || '!NJECS!A',
  author: pkg.author || 'INFECSIA',
  authorBrand: releaseMeta.authorBrand || '!NFECS!A',
  version: pkg.version,
  build: String(releaseMeta.build || '1'),
  codename: releaseMeta.codename || 'Core',
  license: pkg.license || 'MIT',
  description: releaseMeta.tagline || 'universal, classless-first CSS framework',
};

export const BUDGETS = {
  coreGzip: 15 * 1024,
  coreUtilitiesGzip: 30 * 1024,
  fullGzip: 50 * 1024,
};
