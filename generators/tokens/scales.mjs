/**
 * INJECSIA — design token scales for combinatorial utility generation.
 */

export const BREAKPOINTS = [
  ['sm', 640],
  ['md', 768],
  ['lg', 1024],
  ['xl', 1280],
  ['2xl', 1536],
];

export const SPACES = [
  ['0', '0'],
  ['px', '1px'],
  ['0_5', '0.125rem'],
  ['1', '0.25rem'],
  ['1_5', '0.375rem'],
  ['2', '0.5rem'],
  ['2_5', '0.625rem'],
  ['3', '0.75rem'],
  ['3_5', '0.875rem'],
  ['4', '1rem'],
  ['5', '1.25rem'],
  ['6', '1.5rem'],
  ['7', '1.75rem'],
  ['8', '2rem'],
  ['9', '2.25rem'],
  ['10', '2.5rem'],
  ['11', '2.75rem'],
  ['12', '3rem'],
  ['14', '3.5rem'],
  ['16', '4rem'],
  ['20', '5rem'],
  ['24', '6rem'],
  ['28', '7rem'],
  ['32', '8rem'],
  ['36', '9rem'],
  ['40', '10rem'],
  ['44', '11rem'],
  ['48', '12rem'],
  ['52', '13rem'],
  ['56', '14rem'],
  ['60', '15rem'],
  ['64', '16rem'],
  ['72', '18rem'],
  ['80', '20rem'],
  ['96', '24rem'],
];

/** Responsive spacing is intentionally a curated subset to keep the full build lean. */
export const RESPONSIVE_SPACES = new Set(['0', '1', '2', '3', '4', '6', '8', '12', '16']);
export const GAP_SPACES = new Set(['0', '1', '2', '3', '4', '6', '8', '12', '16']);

export function rule(selector, decls, indent = '') {
  return `${indent}${selector}{${decls}}`;
}

export function classes(prefix, list, indent = '') {
  return list.map(([name, decls]) => rule(`.${prefix}${name}`, decls, indent)).join('\n');
}

export function cls(base, name) {
  return `inj-${base ? `${base}-` : ''}${name}`;
}

export function media(bp, min, body) {
  return `@media (min-width:${min}px){\n${body}\n}`;
}
