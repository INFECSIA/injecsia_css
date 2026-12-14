/**
 * INJECSIA CSS Quality Engine — zero dependencies.
 *
 * Parses assembled CSS into structural rules, declarations, at-rule contexts,
 * custom-property dependency graphs, selector specificity tuples, progressive
 * browser feature checks, and SHA-256 integrity digests.
 */
import { createHash } from 'node:crypto';

/** Strip CSS comments while preserving line count offsets for diagnostics. */
export function stripComments(css) {
  let out = '';
  let quote = null;
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    if (quote) {
      out += ch;
      if (ch === '\\' && i + 1 < css.length) {
        out += css[++i];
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
      if (end === -1) throw new Error(`Unterminated comment at offset ${i}`);
      const slice = css.slice(i, end + 2);
      out += slice.replace(/[^\n]/g, ' ');
      i = end + 1;
      continue;
    }
    out += ch;
  }
  if (quote !== null) throw new Error('Unterminated string literal');
  return out;
}

/** Validate bracket/paren/brace/string balance and basic function calls. */
export function validateStructure(css, label = 'css') {
  const clean = stripComments(css);
  let quote = null;
  const stack = [];
  const pairs = { '}': '{', ')': '(', ']': '[' };

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '{' || ch === '(' || ch === '[') {
      stack.push({ ch, index: i });
    } else if (ch === '}' || ch === ')' || ch === ']') {
      const top = stack.pop();
      if (!top || top.ch !== pairs[ch]) {
        const line = clean.slice(0, i).split('\n').length;
        throw new Error(`${label}:${line}: unexpected '${ch}'`);
      }
    }
  }
  if (stack.length > 0) {
    const unclosed = stack[stack.length - 1];
    const line = clean.slice(0, unclosed.index).split('\n').length;
    throw new Error(`${label}:${line}: unclosed '${unclosed.ch}'`);
  }

  // Validate empty var() or unbalanced empty functional calls
  if (/\bvar\(\s*\)/.test(clean)) {
    throw new Error(`${label}: empty var() function detected`);
  }
  return clean;
}

/** Split a CSS string on top-level delimiter outside strings and brackets. */
function splitTopLevel(input, delimiter = ',') {
  const parts = [];
  let start = 0;
  let quote = null;
  let paren = 0;
  let bracket = 0;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '(') paren += 1;
    else if (ch === ')') paren = Math.max(0, paren - 1);
    else if (ch === '[') bracket += 1;
    else if (ch === ']') bracket = Math.max(0, bracket - 1);
    else if (ch === delimiter && paren === 0 && bracket === 0) {
      const segment = input.slice(start, i).trim();
      if (segment) parts.push(segment);
      start = i + 1;
    }
  }
  const tail = input.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

/** Parse declarations inside a CSS declaration block body. */
function parseDeclarations(body) {
  const declarations = [];
  const rawItems = splitTopLevel(body, ';');
  for (const item of rawItems) {
    const colon = item.indexOf(':');
    if (colon === -1) continue;
    const prop = item.slice(0, colon).trim();
    const value = item.slice(colon + 1).trim();
    if (!prop) continue;
    declarations.push({ prop, value });
  }
  return declarations;
}

const AT_RULE_WITH_BLOCK_RE = /^@(layer|media|supports|container|keyframes|-webkit-keyframes|document|scope|starting-style)\b/i;

/** Parse CSS text into flat rule records annotated with active layer/media/supports/container context. */
export function parseCssRules(css) {
  const clean = stripComments(css);
  const rules = [];
  const keyframes = [];
  const layersDeclared = [];

  function walkBlock(text, context) {
    let i = 0;
    const len = text.length;

    while (i < len) {
      while (i < len && /\s/.test(text[i])) i += 1;
      if (i >= len) break;

      // Scan header until top-level '{' or ';'
      let quote = null;
      let paren = 0;
      let bracket = 0;
      let headerEnd = i;
      let kind = 'eof';

      while (headerEnd < len) {
        const ch = text[headerEnd];
        if (quote) {
          if (ch === '\\') headerEnd += 2;
          else if (ch === quote) {
            quote = null;
            headerEnd += 1;
          } else {
            headerEnd += 1;
          }
          continue;
        }
        if (ch === '"' || ch === "'") {
          quote = ch;
          headerEnd += 1;
          continue;
        }
        if (ch === '(') paren += 1;
        else if (ch === ')') paren = Math.max(0, paren - 1);
        else if (ch === '[') bracket += 1;
        else if (ch === ']') bracket = Math.max(0, bracket - 1);
        else if (paren === 0 && bracket === 0) {
          if (ch === '{') {
            kind = 'block';
            break;
          }
          if (ch === ';') {
            kind = 'statement';
            break;
          }
        }
        headerEnd += 1;
      }

      const header = text.slice(i, headerEnd).trim();
      if (kind === 'statement') {
        if (header.startsWith('@layer')) {
          layersDeclared.push(header.replace(/^@layer\s+/, '').trim());
        }
        i = headerEnd + 1;
        continue;
      }

      if (kind === 'eof') break;

      // Match closing brace
      let depth = 1;
      let cursor = headerEnd + 1;
      quote = null;
      while (cursor < len && depth > 0) {
        const ch = text[cursor];
        if (quote) {
          if (ch === '\\') cursor += 2;
          else if (ch === quote) {
            quote = null;
            cursor += 1;
          } else {
            cursor += 1;
          }
          continue;
        }
        if (ch === '"' || ch === "'") {
          quote = ch;
          cursor += 1;
          continue;
        }
        if (ch === '{') depth += 1;
        else if (ch === '}') depth -= 1;
        cursor += 1;
      }

      const body = text.slice(headerEnd + 1, cursor - 1);

      if (/^@keyframes\b/i.test(header)) {
        keyframes.push({
          name: header.replace(/^@keyframes\s+/i, '').trim(),
          layer: context.layer,
        });
      } else if (AT_RULE_WITH_BLOCK_RE.test(header)) {
        const nextContext = { ...context };
        if (header.startsWith('@layer')) {
          nextContext.layer = header.replace(/^@layer\s+/, '').trim();
        } else {
          nextContext.conditions = [...context.conditions, header];
        }
        walkBlock(body, nextContext);
      } else if (header.startsWith('@')) {
        // Other at-rules like @font-face or @property
        rules.push({
          selector: header,
          selectors: [header],
          layer: context.layer,
          scopeKey: `${context.layer || 'root'}|${context.conditions.join('&&')}`,
          declarations: parseDeclarations(body),
          isAtRule: true,
        });
      } else if (header) {
        const selectors = splitTopLevel(header, ',');
        rules.push({
          selector: header,
          selectors,
          layer: context.layer,
          scopeKey: `${context.layer || 'root'}|${context.conditions.join('&&')}`,
          declarations: parseDeclarations(body),
          isAtRule: false,
        });
      }

      i = cursor;
    }
  }

  walkBlock(clean, { layer: null, conditions: [] });
  return { rules, keyframes, layersDeclared };
}

/** Compute specificity tuple [id, classAttrPseudo, type] for a single complex selector. */
export function computeSpecificity(selector) {
  let id = 0;
  let cls = 0;
  let type = 0;

  let i = 0;
  const s = selector.trim();
  while (i < s.length) {
    const ch = s[i];
    if (ch === '[') {
      cls += 1;
      let quote = null;
      i += 1;
      while (i < s.length) {
        if (quote) {
          if (s[i] === '\\') i += 1;
          else if (s[i] === quote) quote = null;
        } else if (s[i] === '"' || s[i] === "'") {
          quote = s[i];
        } else if (s[i] === ']') {
          break;
        }
        i += 1;
      }
      i += 1;
      continue;
    }

    if (ch === '#') {
      id += 1;
      i += 1;
      while (i < s.length && /[a-zA-Z0-9_-]/.test(s[i])) i += 1;
      continue;
    }

    if (ch === '.') {
      cls += 1;
      i += 1;
      while (i < s.length && /[a-zA-Z0-9_-]/.test(s[i])) i += 1;
      continue;
    }

    if (ch === ':' && s[i + 1] === ':') {
      type += 1;
      i += 2;
      while (i < s.length && /[a-zA-Z0-9_-]/.test(s[i])) i += 1;
      if (s[i] === '(') {
        let p = 1;
        i += 1;
        while (i < s.length && p > 0) {
          if (s[i] === '(') p += 1;
          else if (s[i] === ')') p -= 1;
          i += 1;
        }
      }
      continue;
    }

    if (ch === ':') {
      i += 1;
      const nameStart = i;
      while (i < s.length && /[a-zA-Z0-9_-]/.test(s[i])) i += 1;
      const fnName = s.slice(nameStart, i).toLowerCase();

      if (s[i] === '(') {
        let p = 1;
        const innerStart = i + 1;
        i += 1;
        while (i < s.length && p > 0) {
          if (s[i] === '(') p += 1;
          else if (s[i] === ')') p -= 1;
          i += 1;
        }
        const inner = s.slice(innerStart, i - 1);
        if (fnName === 'where') {
          // :where() always contributes 0 specificity
        } else if (fnName === 'is' || fnName === 'not' || fnName === 'has') {
          let maxTuple = [0, 0, 0];
          for (const part of splitTopLevel(inner, ',')) {
            const sub = computeSpecificity(part);
            if (compareSpecificity(sub, maxTuple) > 0) maxTuple = sub;
          }
          id += maxTuple[0];
          cls += maxTuple[1];
          type += maxTuple[2];
        } else {
          cls += 1;
        }
      } else {
        cls += 1;
      }
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      const start = i;
      while (i < s.length && /[a-zA-Z0-9_-]/.test(s[i])) i += 1;
      const ident = s.slice(start, i);
      if (ident !== '*') type += 1;
      continue;
    }

    i += 1;
  }

  return [id, cls, type];
}

export function compareSpecificity(a, b) {
  if (a[0] !== b[0]) return a[0] - b[0];
  if (a[1] !== b[1]) return a[1] - b[1];
  return a[2] - b[2];
}

function extractVarRefs(value) {
  const refs = [];
  const re = /var\(\s*(--[a-zA-Z0-9_-]+)\s*(,)?/g;
  let m;
  while ((m = re.exec(value))) {
    refs.push({ name: m[1], hasFallback: Boolean(m[2]) });
  }
  return refs;
}

/** Detect cycles in custom property dependency graph. */
function findTokenCycles(edges) {
  const cycles = [];
  const state = new Map(); // 0=visiting, 1=done

  function dfs(node, stack) {
    state.set(node, 0);
    const deps = edges.get(node) || [];
    for (const dep of deps) {
      if (state.get(dep) === 0) {
        const idx = stack.indexOf(dep);
        cycles.push([...stack.slice(idx), dep]);
      } else if (!state.has(dep) && edges.has(dep)) {
        dfs(dep, [...stack, dep]);
      }
    }
    state.set(node, 1);
  }

  for (const node of edges.keys()) {
    if (!state.has(node)) dfs(node, [node]);
  }
  return cycles;
}

/** Analyze assembled CSS and emit comprehensive quality metrics. */
export function analyzeCss(css, { label = 'injecsia.css' } = {}) {
  validateStructure(css, label);
  const { rules, keyframes, layersDeclared } = parseCssRules(css);

  const duplicateDeclarations = [];
  const seenScopeDeclarations = new Map(); // scopeSelKey -> Map(prop -> layer)
  const collidingRules = [];
  const modularSplitSelectors = new Set();
  const declaredTokens = new Set();
  const tokenEdges = new Map();
  const referencedTokens = new Map(); // name -> { count, withoutFallback }
  const specificityByLayer = {};

  for (const rule of rules) {
    const layerName = rule.layer || 'unlayered';
    if (!specificityByLayer[layerName]) {
      specificityByLayer[layerName] = {
        ruleCount: 0,
        maxSpecificity: [0, 0, 0],
        maxSelector: null,
      };
    }

    if (!rule.isAtRule) {
      specificityByLayer[layerName].ruleCount += 1;
      for (const sel of rule.selectors) {
        const spec = computeSpecificity(sel);
        if (compareSpecificity(spec, specificityByLayer[layerName].maxSpecificity) > 0) {
          specificityByLayer[layerName].maxSpecificity = spec;
          specificityByLayer[layerName].maxSelector = sel;
        }
      }

      const normalizedSel = rule.selector.replace(/\s+/g, ' ').trim();
      const scopeSelKey = `${rule.scopeKey}::${normalizedSel}`;
      if (seenScopeDeclarations.has(scopeSelKey)) {
        modularSplitSelectors.add(normalizedSel);
        const existingProps = seenScopeDeclarations.get(scopeSelKey);
        for (const decl of rule.declarations) {
          if (existingProps.has(decl.prop)) {
            collidingRules.push({
              layer: layerName,
              selector: normalizedSel,
              property: decl.prop,
            });
          } else {
            existingProps.add(decl.prop);
          }
        }
      } else {
        seenScopeDeclarations.set(
          scopeSelKey,
          new Set(rule.declarations.map((d) => d.prop))
        );
      }
    }

    // Check duplicate declarations in the same rule block (allowing consecutive fallback patterns)
    const propIndices = new Map();
    for (let idx = 0; idx < rule.declarations.length; idx++) {
      const { prop, value } = rule.declarations[idx];
      if (prop.startsWith('--')) {
        declaredTokens.add(prop);
        const refs = extractVarRefs(value);
        if (!tokenEdges.has(prop)) tokenEdges.set(prop, []);
        for (const r of refs) {
          tokenEdges.get(prop).push(r.name);
        }
      }

      for (const ref of extractVarRefs(value)) {
        if (!referencedTokens.has(ref.name)) {
          referencedTokens.set(ref.name, { count: 0, withoutFallback: 0 });
        }
        const entry = referencedTokens.get(ref.name);
        entry.count += 1;
        if (!ref.hasFallback) entry.withoutFallback += 1;
      }

      const prevIdx = propIndices.get(prop);
      if (prevIdx !== undefined) {
        const prevDecl = rule.declarations[prevIdx];
        const isConsecutiveFallback = prevIdx === idx - 1 && prevDecl.value !== value;
        if (!isConsecutiveFallback) {
          duplicateDeclarations.push({
            layer: layerName,
            selector: rule.selector,
            property: prop,
          });
        }
      }
      propIndices.set(prop, idx);
    }
  }

  const undefinedRequiredTokens = [];
  const publicApiOnlyTokens = [];
  for (const [name, info] of referencedTokens.entries()) {
    if (name.startsWith('--inj-') && !declaredTokens.has(name) && info.withoutFallback > 0) {
      undefinedRequiredTokens.push(name);
    }
  }
  for (const name of declaredTokens) {
    if (name.startsWith('--inj-') && !referencedTokens.has(name)) {
      publicApiOnlyTokens.push(name);
    }
  }

  const tokenCycles = findTokenCycles(tokenEdges);

  const progressiveFeatures = {
    cascadeLayers: css.includes('@layer '),
    oklchWithHexFallback: css.includes('@supports (color: oklch('),
    hasSelector: css.includes(':has('),
    containerQueries: css.includes('@container'),
    scrollDrivenAnimations: css.includes('animation-timeline:'),
    popoverApi: css.includes(':popover-open') || css.includes('[popover]'),
    textWrapBalance: css.includes('text-wrap: balance'),
    dynamicViewportUnits: css.includes('100dvh'),
    forcedColors: css.includes('forced-colors: active'),
    reducedMotion: css.includes('prefers-reduced-motion: reduce'),
  };

  return {
    ruleCount: rules.length,
    keyframeCount: keyframes.length,
    layersDeclared,
    duplicateDeclarations,
    collidingRules,
    modularSplitSelectors: [...modularSplitSelectors],
    tokens: {
      declaredCount: declaredTokens.size,
      referencedCount: referencedTokens.size,
      undefinedRequiredTokens,
      publicApiOnlyTokens,
      cycles: tokenCycles,
    },
    specificityByLayer,
    progressiveFeatures,
  };
}

export function sha256(content) {
  return createHash('sha256').update(content).digest('hex');
}
