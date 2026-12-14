function isWhitespaceCode(code) {
  return (
    code === 32 ||
    code === 9 ||
    code === 10 ||
    code === 13 ||
    code === 12 ||
    code === 11 ||
    (code >= 128 && /\s/.test(String.fromCharCode(code)))
  );
}

function isNoSpaceBefore(code) {
  return (
    code === -1 ||
    code === 123 || // {
    code === 125 || // }
    code === 59 || // ;
    code === 44 || // ,
    code === 58 || // :
    code === 62 || // >
    code === 126 // ~
  );
}

function isNoSpaceAfter(code) {
  return (
    code === -1 ||
    code === 123 || // {
    code === 125 || // }
    code === 59 || // ;
    code === 44 || // ,
    code === 62 || // >
    code === 126 // ~
  );
}

/**
 * Conservative CSS minifier. Keeps string contents untouched, keeps the
 * whitespace that descendant selectors and calc()/media queries require, and
 * strips comments and the final semicolon of every block.
 */
export function minifyCss(css) {
  const len = css.length;
  const parts = [];
  let chunkStart = 0;
  let lastCode = -1;

  for (let i = 0; i < len; i++) {
    const code = css.charCodeAt(i);

    if (code === 34 || code === 39) {
      // Flush preceding normal slice, then copy entire string literal in one slice
      if (i > chunkStart) {
        parts.push(css.slice(chunkStart, i));
      }
      const strStart = i;
      i += 1;
      while (i < len) {
        const sc = css.charCodeAt(i);
        if (sc === 92) {
          i += 2;
          continue;
        }
        if (sc === code) {
          break;
        }
        i += 1;
      }
      const sliceEnd = Math.min(i + 1, len);
      const strSlice = css.slice(strStart, sliceEnd);
      parts.push(strSlice);
      lastCode = strSlice.charCodeAt(strSlice.length - 1);
      chunkStart = sliceEnd;
      continue;
    }

    if (code === 47 && css.charCodeAt(i + 1) === 42) {
      if (i > chunkStart) {
        parts.push(css.slice(chunkStart, i));
        lastCode = css.charCodeAt(i - 1);
      }
      const end = css.indexOf('*/', i + 2);
      if (end === -1) {
        chunkStart = len;
        break;
      }
      i = end + 1;
      chunkStart = i + 1;
      continue;
    }

    if (isWhitespaceCode(code)) {
      if (i > chunkStart) {
        parts.push(css.slice(chunkStart, i));
        lastCode = css.charCodeAt(i - 1);
      }
      let j = i + 1;
      while (j < len && isWhitespaceCode(css.charCodeAt(j))) j += 1;
      const nextCode = j < len ? css.charCodeAt(j) : -1;
      if (!isNoSpaceBefore(lastCode) && !isNoSpaceAfter(nextCode)) {
        parts.push(' ');
        lastCode = 32;
      }
      i = j - 1;
      chunkStart = j;
      continue;
    }

    if (code === 59) {
      let j = i + 1;
      while (j < len && isWhitespaceCode(css.charCodeAt(j))) j += 1;
      if (css.charCodeAt(j) === 125) {
        if (i > chunkStart) {
          parts.push(css.slice(chunkStart, i));
          lastCode = css.charCodeAt(i - 1);
        }
        chunkStart = i + 1;
      }
    }
  }

  if (chunkStart < len) {
    parts.push(css.slice(chunkStart, len));
  }

  return parts.join('').trim();
}
