#!/usr/bin/env node
/**
 * INJECSIA build — zero dependencies.
 *
 * Orchestrates utility generation, CSS bundle concatenation/minification,
 * statistics generation, and generated documentation assets.
 */
import { META } from './config/build.config.mjs';
import { runGenerators } from './tasks/generate.mjs';
import { buildCssBundles } from './tasks/build-css.mjs';
import { buildDocsAssets } from './tasks/build-docs.mjs';
import { buildStatsAndPackage } from './tasks/build-stats.mjs';

export async function runBuild() {
  const generated = await runGenerators();
  const files = await buildCssBundles(generated);
  const stats = await buildStatsAndPackage(files, generated.animationNames);
  await buildDocsAssets(generated.animationNames);
  return stats;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runBuild()
    .then((stats) => {
      const total = stats.files.find((file) => file.name === 'injecsia.css');
      console.log(`${META.displayName} v${META.version} "${META.codename}" build ${META.build}`);
      console.log(`  ${stats.keyframes} keyframes, ${stats.classes} utility/component classes`);
      console.log(
        `  full:      ${(stats.full.raw / 1024).toFixed(1)} KB raw / ${(total.gzip / 1024).toFixed(1)} KB gzip`
      );
      console.log(`  minified:  ${(total.minified / 1024).toFixed(1)} KB`);
      for (const file of stats.files) {
        console.log(
          `  ${file.name.padEnd(24)} ${(file.raw / 1024).toFixed(1).padStart(7)} KB raw  ${(file.gzip / 1024).toFixed(1).padStart(6)} KB gzip`
        );
      }
    })
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}
