import { gzipSync } from 'node:zlib';
import { META } from '../config/build.config.mjs';

export function gzipSize(text) {
  return gzipSync(Buffer.from(text, 'utf8'), { level: 9 }).length;
}

export function countClasses(css) {
  const names = new Set();
  const re = /\.(inj-[a-zA-Z0-9_-]+)/g;
  let match;
  while ((match = re.exec(css))) names.add(match[1]);
  return names.size;
}

export function banner(extra = '') {
  return `/*! ${META.displayName} v${META.version} "${META.codename}" build ${META.build} | ${META.license} | ${META.description}${extra ? ` | ${extra}` : ''} */\n`;
}
