import { SPACES, GAP_SPACES, rule } from '../tokens/scales.mjs';

export const SPACING_PROPS = [
  ['m', 'margin'],
  ['mx', 'margin-inline'],
  ['my', 'margin-block'],
  ['mt', 'margin-block-start'],
  ['mb', 'margin-block-end'],
  ['ms', 'margin-inline-start'],
  ['me', 'margin-inline-end'],
  ['ml', 'margin-left'],
  ['mr', 'margin-right'],
  ['p', 'padding'],
  ['px', 'padding-inline'],
  ['py', 'padding-block'],
  ['pt', 'padding-block-start'],
  ['pb', 'padding-block-end'],
  ['ps', 'padding-inline-start'],
  ['pe', 'padding-inline-end'],
  ['pl', 'padding-left'],
  ['pr', 'padding-right'],
];

export function generateSpacingUtilities() {
  const out = [];
  for (const [prop, decl] of SPACING_PROPS) {
    for (const [key] of SPACES) {
      out.push(rule(`.inj-${prop}-${key}`, `${decl}:var(--inj-space-${key})`));
    }
  }
  return out;
}

export function generateGapUtilities() {
  const out = [];
  for (const [key] of SPACES) {
    if (!GAP_SPACES.has(key)) continue;
    out.push(rule(`.inj-gap-${key}`, `gap:var(--inj-space-${key})`));
    out.push(rule(`.inj-gap-x-${key}`, `column-gap:var(--inj-space-${key})`));
    out.push(rule(`.inj-gap-y-${key}`, `row-gap:var(--inj-space-${key})`));
  }
  return out;
}
