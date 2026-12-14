import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { DIST, ROOT } from '../config/build.config.mjs';
import { SUBSETS } from '../config/entries.config.mjs';
import { OUTPUTS } from '../config/output.config.mjs';
import { assembleBundle } from '../bundlers/concatenate.mjs';
import { minifyCss } from '../bundlers/minify.mjs';
import { banner, gzipSize } from '../bundlers/optimize.mjs';

export async function buildCssBundles(generated) {
  await mkdir(DIST, { recursive: true });
  const files = [];

  for (const [key, fileName] of Object.entries(OUTPUTS)) {
    const css = banner() + (await assembleBundle(SUBSETS[key], generated));
    const min = banner() + minifyCss(css);
    const rel = `dist/${fileName}`;
    const minRel = rel.replace(/\.css$/, '.min.css');

    await writeFile(path.join(ROOT, rel), css);
    await writeFile(path.join(ROOT, minRel), min);

    files.push({
      name: fileName,
      min: path.basename(minRel),
      raw: Buffer.byteLength(css),
      minified: Buffer.byteLength(min),
      gzip: gzipSize(min),
      gzipRaw: gzipSize(css),
    });
  }

  // Layer-only alias bundle
  const fullCss = await readFile(path.join(DIST, 'injecsia.css'), 'utf8');
  await writeFile(path.join(DIST, 'injecsia.layers.css'), fullCss);

  return files;
}
