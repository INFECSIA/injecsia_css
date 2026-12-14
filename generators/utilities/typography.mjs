import { classes } from '../tokens/scales.mjs';

export const TEXT_ALIGN = [
  ['text-start', 'text-align:start'],
  ['text-center', 'text-align:center'],
  ['text-end', 'text-align:end'],
  ['text-justify', 'text-align:justify'],
  ['text-left', 'text-align:left'],
  ['text-right', 'text-align:right'],
];

export const TEXT_SIZES = [
  ['text-xs', 'font-size:var(--inj-fs-xs)'],
  ['text-sm', 'font-size:var(--inj-fs-sm)'],
  ['text-base', 'font-size:var(--inj-fs-base)'],
  ['text-lg', 'font-size:var(--inj-fs-lg)'],
  ['text-xl', 'font-size:var(--inj-fs-xl)'],
  ['text-2xl', 'font-size:var(--inj-fs-2xl)'],
  ['text-3xl', 'font-size:var(--inj-fs-3xl)'],
  ['text-4xl', 'font-size:var(--inj-fs-4xl)'],
  ['text-5xl', 'font-size:var(--inj-fs-5xl)'],
  ['text-6xl', 'font-size:var(--inj-fs-6xl)'],
];

export function generateTypographyUtilities() {
  return [classes('inj-', TEXT_ALIGN)];
}
