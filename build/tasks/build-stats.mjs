import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { BUDGETS, DIST, META } from '../config/build.config.mjs';
import { LAYERS } from '../config/layers.config.mjs';
import { countClasses, gzipSize } from '../bundlers/optimize.mjs';

export async function buildStatsAndPackage(files, animationNames) {
  const fullCss = await readFile(path.join(DIST, 'injecsia.css'), 'utf8');
  const fullMin = await readFile(path.join(DIST, 'injecsia.min.css'), 'utf8');
  const coreMin = await readFile(path.join(DIST, 'injecsia.core.min.css'));
  const utilitiesMin = await readFile(path.join(DIST, 'injecsia.utilities.min.css'));

  const sortedFiles = [...files].sort((a, b) => b.raw - a.raw);

  const stats = {
    name: META.name,
    displayName: META.displayName,
    author: META.author,
    version: META.version,
    build: META.build,
    codename: META.codename,
    generatedAt: new Date().toISOString(),
    keyframes: animationNames.length,
    animations: animationNames,
    layers: LAYERS,
    files: sortedFiles,
    budgets: BUDGETS,
    classes: countClasses(fullMin),
    full: {
      raw: Buffer.byteLength(fullCss),
      gzip: gzipSize(fullMin),
    },
    corePlusUtilitiesGzip: gzipSize(Buffer.concat([coreMin, utilitiesMin])),
  };

  await writeFile(path.join(DIST, 'stats.json'), `${JSON.stringify(stats, null, 2)}\n`);

  const distPkg = {
    name: META.name,
    version: META.version,
    description: `!NJECS!A (INJECSIA) distribution bundles`,
    license: META.license,
    author: META.author,
    sideEffects: ['*.css'],
  };
  await writeFile(path.join(DIST, 'package.json'), `${JSON.stringify(distPkg, null, 2)}\n`);

  return stats;
}
