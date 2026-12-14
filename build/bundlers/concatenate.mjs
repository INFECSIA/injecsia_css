import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { SRC } from '../config/build.config.mjs';
import { LAYER_STATEMENT } from '../config/layers.config.mjs';
import { PARTS } from '../config/entries.config.mjs';

const readSource = (rel) => readFile(path.join(SRC, rel), 'utf8');

export async function assembleBundle(keys, generated = {}) {
  const chunks = [];

  for (const part of PARTS) {
    if (!keys.includes(part.key)) continue;
    for (const file of part.files) {
      const content = (await readSource(file)).trim();
      if (content) chunks.push(content);
    }
  }

  if (keys.includes('anim-utils') && generated.animationUtilities) {
    chunks.push(generated.animationUtilities);
  }

  if (keys.includes('utilities-generated') && generated.utilities) {
    chunks.push(generated.utilities);
  }

  return `${LAYER_STATEMENT}\n\n${chunks.join('\n\n')}\n`;
}
