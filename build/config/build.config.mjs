import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SRC = path.join(ROOT, 'src');
export const DIST = path.join(ROOT, 'dist');
export const DOCS = path.join(ROOT, 'docs');

export const META = {
  name: 'injecsia',
  displayName: '!NJECS!A',
  author: 'INFECSIA',
  version: '1.3.7',
  build: '3117',
  codename: 'Delta',
  license: 'MIT',
  description: 'universal, classless-first CSS framework',
};

export const BUDGETS = {
  coreGzip: 15 * 1024,
  coreUtilitiesGzip: 30 * 1024,
  fullGzip: 50 * 1024,
};
