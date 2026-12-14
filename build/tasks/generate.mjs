import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { SRC } from '../config/build.config.mjs';
import { ANIMATION_KEYFRAME_FILES } from '../config/entries.config.mjs';
import {
  generateUtilities,
  generateAnimationUtilities,
  extractKeyframeNames,
} from '../../generators/index.mjs';

export async function runGenerators() {
  const animationSources = await Promise.all(
    ANIMATION_KEYFRAME_FILES.map((file) => readFile(path.join(SRC, file), 'utf8'))
  );
  const animationNames = extractKeyframeNames(animationSources.join('\n'));

  if (animationNames.length < 100) {
    throw new Error(`Expected 100+ keyframes, found ${animationNames.length}`);
  }

  return {
    animationNames,
    animationUtilities: generateAnimationUtilities(animationNames),
    utilities: generateUtilities(),
  };
}
