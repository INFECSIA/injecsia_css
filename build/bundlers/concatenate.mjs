import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { SRC } from '../config/build.config.mjs';
import { LAYER_STATEMENT } from '../config/layers.config.mjs';
import { PARTS } from '../config/entries.config.mjs';

const readSource = (rel) => readFile(path.join(SRC, rel), 'utf8');

export async function assembleBundle(keys, generated = {}) {
  const keySet = new Set(keys);
  const selectedParts = PARTS.filter((part) => keySet.has(part.key));

  // Read all matched source modules concurrently while preserving exact PARTS order
  const fileReads = await Promise.all(
    selectedParts.map((part) => Promise.all(part.files.map((file) => readSource(file))))
  );

  const chunks = [];
  for (const contents of fileReads) {
    for (const raw of contents) {
      const content = raw.trim();
      if (content) chunks.push(content);
    }
  }

  if (keySet.has('anim-utils') && generated.animationUtilities) {
    chunks.push(generated.animationUtilities);
  }

  if (keySet.has('utilities-generated') && generated.utilities) {
    chunks.push(generated.utilities);
  }

  return `${LAYER_STATEMENT}\n\n${chunks.join('\n\n')}\n`;
}
