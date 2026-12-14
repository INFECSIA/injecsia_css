import { classes, rule } from '../tokens/scales.mjs';

export const DISPLAY = [
  ['block', 'display:block'],
  ['inline-block', 'display:inline-block'],
  ['inline', 'display:inline'],
  ['flex', 'display:flex'],
  ['inline-flex', 'display:inline-flex'],
  ['grid', 'display:grid'],
  ['inline-grid', 'display:inline-grid'],
  ['contents', 'display:contents'],
  ['flow-root', 'display:flow-root'],
  ['table', 'display:table'],
  ['table-cell', 'display:table-cell'],
  ['hidden', 'display:none'],
];

export const FLEX_DIRECTION = [
  ['flex-row', 'flex-direction:row'],
  ['flex-row-reverse', 'flex-direction:row-reverse'],
  ['flex-col', 'flex-direction:column'],
  ['flex-col-reverse', 'flex-direction:column-reverse'],
];

export const FLEX_WRAP = [
  ['flex-wrap', 'flex-wrap:wrap'],
  ['flex-nowrap', 'flex-wrap:nowrap'],
  ['flex-wrap-reverse', 'flex-wrap:wrap-reverse'],
];

export const ITEMS = [
  ['items-start', 'align-items:flex-start'],
  ['items-center', 'align-items:center'],
  ['items-end', 'align-items:flex-end'],
  ['items-stretch', 'align-items:stretch'],
  ['items-baseline', 'align-items:baseline'],
];

export const JUSTIFY = [
  ['justify-start', 'justify-content:flex-start'],
  ['justify-center', 'justify-content:center'],
  ['justify-end', 'justify-content:flex-end'],
  ['justify-between', 'justify-content:space-between'],
  ['justify-around', 'justify-content:space-around'],
  ['justify-evenly', 'justify-content:space-evenly'],
];

export const SELF = [
  ['self-auto', 'align-self:auto'],
  ['self-start', 'align-self:flex-start'],
  ['self-center', 'align-self:center'],
  ['self-end', 'align-self:flex-end'],
  ['self-stretch', 'align-self:stretch'],
];

export const ORDERS = [
  ['order-first', 'order:-9999'],
  ['order-last', 'order:9999'],
  ['order-none', 'order:0'],
  ...Array.from({ length: 12 }, (_, index) => [`order-${index + 1}`, `order:${index + 1}`]),
];

export function generateLayoutUtilities() {
  const out = [];

  // Display
  out.push(classes('inj-', DISPLAY));

  // Flex
  out.push(classes('inj-', FLEX_DIRECTION));
  out.push(classes('inj-', FLEX_WRAP));
  out.push(classes('inj-', ITEMS));
  out.push(classes('inj-', JUSTIFY));
  out.push(classes('inj-', SELF));
  out.push('.inj-flex-1{flex:1 1 0%}');
  out.push('.inj-flex-auto{flex:1 1 auto}');
  out.push('.inj-flex-initial{flex:0 1 auto}');
  out.push('.inj-flex-none{flex:none}');
  out.push('.inj-grow{flex-grow:1}');
  out.push('.inj-grow-0{flex-grow:0}');
  out.push('.inj-shrink{flex-shrink:1}');
  out.push('.inj-shrink-0{flex-shrink:0}');

  // Grid
  for (let i = 1; i <= 12; i++) {
    out.push(rule(`.inj-grid-cols-${i}`, `grid-template-columns:repeat(${i},minmax(0,1fr))`));
    out.push(rule(`.inj-col-span-${i}`, `grid-column:span ${i} / span ${i}`));
  }
  out.push('.inj-col-span-full{grid-column:1 / -1}');
  out.push('.inj-grid-auto{grid-template-columns:repeat(auto-fit,minmax(min(var(--inj-grid-min,16rem),100%),1fr))}');

  return out;
}
