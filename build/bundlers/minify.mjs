/**
 * Conservative CSS minifier. Keeps string contents untouched, keeps the
 * whitespace that descendant selectors and calc()/media queries require, and
 * strips comments and the final semicolon of every block.
 */
export function minifyCss(css) {
  let out = '';
  let quote = null;

  for (let i = 0; i < css.length; i++) {
    const ch = css[i];

    if (quote) {
      out += ch;
      if (ch === '\\') {
        out += css[++i] ?? '';
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
      out += ch;
      continue;
    }

    if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      i = end === -1 ? css.length : end + 1;
      continue;
    }

    if (/\s/.test(ch)) {
      let j = i;
      while (j < css.length && /\s/.test(css[j])) j += 1;
      const prev = out[out.length - 1];
      const next = css[j];
      const noSpaceBefore = prev === undefined || '{};,:>~'.includes(prev);
      const noSpaceAfter = next === undefined || '{};,>~'.includes(next);
      if (!noSpaceBefore && !noSpaceAfter) out += ' ';
      i = j - 1;
      continue;
    }

    if (ch === ';') {
      let j = i + 1;
      while (j < css.length && /\s/.test(css[j])) j += 1;
      if (css[j] === '}') continue;
    }

    out += ch;
  }

  return out.trim();
}
