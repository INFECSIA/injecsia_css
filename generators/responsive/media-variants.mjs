import {
  BREAKPOINTS,
  SPACES,
  RESPONSIVE_SPACES,
  GAP_SPACES,
  rule,
  cls,
  media,
} from '../tokens/scales.mjs';
import {
  SPACING_PROPS,
  DISPLAY,
  FLEX_DIRECTION,
  FLEX_WRAP,
  ITEMS,
  JUSTIFY,
  SELF,
  ORDERS,
  WIDTHS,
  HEIGHTS,
  MIN_WIDTHS,
  MAX_WIDTHS,
  MIN_HEIGHTS,
  MAX_HEIGHTS,
  TEXT_ALIGN,
  TEXT_SIZES,
} from '../utilities/index.mjs';

export function generateResponsiveVariants() {
  const out = [];

  for (const [bp, min] of BREAKPOINTS) {
    const body = [];

    for (const [name, decls] of DISPLAY) body.push(rule(`.${cls(bp, name)}`, decls, '  '));
    for (const [name, decls] of FLEX_DIRECTION) body.push(rule(`.${cls(bp, name)}`, decls, '  '));
    for (const [name, decls] of FLEX_WRAP) body.push(rule(`.${cls(bp, name)}`, decls, '  '));
    for (const [name, decls] of ITEMS) body.push(rule(`.${cls(bp, name)}`, decls, '  '));
    for (const [name, decls] of JUSTIFY) body.push(rule(`.${cls(bp, name)}`, decls, '  '));
    for (const [name, decls] of SELF) body.push(rule(`.${cls(bp, name)}`, decls, '  '));
    for (const [name, decls] of TEXT_ALIGN) body.push(rule(`.${cls(bp, name)}`, decls, '  '));
    for (const [name, decls] of TEXT_SIZES) body.push(rule(`.${cls(bp, name)}`, decls, '  '));
    for (const [name, decls] of WIDTHS) body.push(rule(`.${cls(bp, name)}`, decls, '  '));
    for (const [name, decls] of HEIGHTS) body.push(rule(`.${cls(bp, name)}`, decls, '  '));
    for (const [name, decls] of MIN_WIDTHS) body.push(rule(`.${cls(bp, name)}`, decls, '  '));
    for (const [name, decls] of MAX_WIDTHS) body.push(rule(`.${cls(bp, name)}`, decls, '  '));
    for (const [name, decls] of MIN_HEIGHTS) body.push(rule(`.${cls(bp, name)}`, decls, '  '));
    for (const [name, decls] of MAX_HEIGHTS) body.push(rule(`.${cls(bp, name)}`, decls, '  '));
    for (const [name, decls] of ORDERS) body.push(rule(`.${cls(bp, name)}`, decls, '  '));

    for (let i = 1; i <= 12; i++) {
      body.push(rule(`.${cls(bp, `grid-cols-${i}`)}`, `grid-template-columns:repeat(${i},minmax(0,1fr))`, '  '));
      body.push(rule(`.${cls(bp, `col-span-${i}`)}`, `grid-column:span ${i} / span ${i}`, '  '));
    }

    for (const [prop, decl] of SPACING_PROPS) {
      for (const [key] of SPACES) {
        if (!RESPONSIVE_SPACES.has(key)) continue;
        body.push(rule(`.${cls(bp, `${prop}-${key}`)}`, `${decl}:var(--inj-space-${key})`, '  '));
      }
    }

    for (const [key] of SPACES) {
      if (!GAP_SPACES.has(key)) continue;
      body.push(rule(`.${cls(bp, `gap-${key}`)}`, `gap:var(--inj-space-${key})`, '  '));
    }

    out.push(media(bp, min, body.join('\n')));
  }

  return out;
}
