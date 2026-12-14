import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { BUDGETS, DIST, META } from '../config/build.config.mjs';
import { LAYERS } from '../config/layers.config.mjs';
import { countClasses, gzipSize } from '../bundlers/optimize.mjs';
import { analyzeCss, sha256 } from '../analyzers/css-analyzer.mjs';

export async function buildStatsAndPackage(files, animationNames) {
  const fullCss = await readFile(path.join(DIST, 'injecsia.css'), 'utf8');
  const fullMin = await readFile(path.join(DIST, 'injecsia.min.css'), 'utf8');
  const coreMin = await readFile(path.join(DIST, 'injecsia.core.min.css'));
  const utilitiesMin = await readFile(path.join(DIST, 'injecsia.utilities.min.css'));

  const filesWithChecksums = [];
  for (const file of [...files].sort((a, b) => b.raw - a.raw)) {
    const rawBuf = await readFile(path.join(DIST, file.name));
    const minBuf = await readFile(path.join(DIST, file.min));
    filesWithChecksums.push({
      ...file,
      sha256: sha256(rawBuf),
      minSha256: sha256(minBuf),
    });
  }

  const quality = analyzeCss(fullCss, { label: 'dist/injecsia.css' });

  const stats = {
    name: META.name,
    displayName: META.displayName,
    author: META.author,
    authorBrand: META.authorBrand,
    version: META.version,
    build: META.build,
    codename: META.codename,
    generatedAt: new Date().toISOString(),
    keyframes: animationNames.length,
    animations: animationNames,
    layers: LAYERS,
    files: filesWithChecksums,
    budgets: BUDGETS,
    classes: countClasses(fullMin),
    tokensDeclared: quality.tokens.declaredCount,
    rules: quality.ruleCount,
    full: {
      raw: Buffer.byteLength(fullCss),
      gzip: gzipSize(fullMin),
    },
    corePlusUtilitiesGzip: gzipSize(Buffer.concat([coreMin, utilitiesMin])),
  };

  await writeFile(path.join(DIST, 'stats.json'), `${JSON.stringify(stats, null, 2)}\n`);
  await writeFile(
    path.join(DIST, 'quality-report.json'),
    `${JSON.stringify(
      {
        version: META.version,
        build: META.build,
        codename: META.codename,
        files: filesWithChecksums.map((f) => ({
          name: f.name,
          sha256: f.sha256,
          minSha256: f.minSha256,
        })),
        quality,
      },
      null,
      2
    )}\n`
  );

  const distPkg = {
    name: META.name,
    version: META.version,
    description: `${META.displayName} (INJECSIA) distribution bundles`,
    license: META.license,
    author: META.author,
    sideEffects: ['*.css'],
  };
  await writeFile(path.join(DIST, 'package.json'), `${JSON.stringify(distPkg, null, 2)}\n`);

  return stats;
}
