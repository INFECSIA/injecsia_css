#!/usr/bin/env node
/**
 * INJECSIA audit — quality gates that do not need a browser.
 *
 * Verifies bundle sizes against the published budgets, metadata single source
 * of truth, SHA-256 checksums, CSS quality report, layer structure,
 * reduced-motion handling, and the documentation set.
 */
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { META } from '../build/config/build.config.mjs';
import { sha256 } from '../build/analyzers/css-analyzer.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const DOCS = path.join(ROOT, 'docs');

const checks = [];
const info = [];

function check(name, condition, detail = '') {
  checks.push({ name, ok: Boolean(condition), detail });
}

function kb(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

async function exists(file) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const stats = JSON.parse(await readFile(path.join(DIST, 'stats.json'), 'utf8'));
  const qualityReport = JSON.parse(await readFile(path.join(DIST, 'quality-report.json'), 'utf8'));
  const nav = JSON.parse(await readFile(path.join(DOCS, 'config', 'navigation.json'), 'utf8'));
  const distPkg = JSON.parse(await readFile(path.join(DIST, 'package.json'), 'utf8'));
  const full = await readFile(path.join(DIST, 'injecsia.css'), 'utf8');
  const min = await readFile(path.join(DIST, 'injecsia.min.css'), 'utf8');

  const requiredFiles = [
    'injecsia.css',
    'injecsia.min.css',
    'injecsia.core.css',
    'injecsia.core.min.css',
    'injecsia.tokens.css',
    'injecsia.reset.css',
    'injecsia.utilities.css',
    'injecsia.animations.css',
    'injecsia.components.css',
    'injecsia.layers.css',
    'stats.json',
    'quality-report.json',
    'package.json',
  ];

  for (const file of requiredFiles) {
    check(`dist/${file}`, await exists(path.join(DIST, file)));
  }

  const requiredDocs = [
    'index.html',
    'elements.html',
    'attributes.html',
    'animations.html',
    'utilities.html',
    'themes.html',
    'COMPONENTS.md',
    'assets/demo.css',
    'assets/demo.js',
    'assets/animations.generated.js',
  ];

  for (const file of requiredDocs) {
    check(`docs/${file}`, await exists(path.join(DOCS, file)));
  }

  const layerOrder = [
    'injecsia.reset',
    'injecsia.tokens',
    'injecsia.base',
    'injecsia.elements',
    'injecsia.attributes',
    'injecsia.states',
    'injecsia.layout',
    'injecsia.components',
    'injecsia.animations',
    'injecsia.utilities',
    'injecsia.themes',
  ];

  let cursor = -1;
  let ordered = true;
  for (const layer of layerOrder) {
    const index = full.indexOf(`@layer ${layer}`);
    if (index === -1 || index < cursor) ordered = false;
    cursor = index;
  }
  check('layer declaration order', ordered && full.includes('@layer injecsia.reset,'));

  const pkg = JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8'));
  check(`package version matches META (${META.version})`, pkg.version === META.version);
  check(
    'single-source metadata synced across stats/docs/dist',
    stats.version === META.version &&
      stats.build === META.build &&
      stats.codename === META.codename &&
      nav.version === META.version &&
      nav.build === META.build &&
      nav.codename === META.codename &&
      distPkg.version === META.version
  );
  check('prepack build hook configured', pkg.scripts?.prepack === 'npm run build');
  check(
    'bundle identity banner',
    full.startsWith(`/*! ${META.displayName} v${META.version} "${META.codename}" build ${META.build}`)
  );
  check('legacy prefixes removed', !full.includes('--u-') && !/\.u-[a-z]/.test(full));

  // Verify SHA-256 bundle checksums match files on disk
  let checksumsValid = Array.isArray(stats.files) && stats.files.length > 0;
  for (const file of stats.files || []) {
    const rawBuf = await readFile(path.join(DIST, file.name));
    const minBuf = await readFile(path.join(DIST, file.min));
    if (sha256(rawBuf) !== file.sha256 || sha256(minBuf) !== file.minSha256) {
      checksumsValid = false;
    }
  }
  check('bundle SHA-256 integrity checksums verified', checksumsValid);

  // Verify CSS AST quality gates
  const q = qualityReport.quality || {};
  check(
    'CSS AST zero duplicate declarations',
    Array.isArray(q.duplicateDeclarations) && q.duplicateDeclarations.length === 0
  );
  check(
    'CSS AST zero colliding selector rules',
    Array.isArray(q.collidingRules) && q.collidingRules.length === 0
  );
  check(
    'CSS AST zero undefined required tokens',
    Array.isArray(q.tokens?.undefinedRequiredTokens) && q.tokens.undefinedRequiredTokens.length === 0
  );
  check(
    'CSS AST zero circular token dependencies',
    Array.isArray(q.tokens?.cycles) && q.tokens.cycles.length === 0
  );

  const reset = await readFile(path.join(ROOT, 'src', 'foundations', 'reset', 'normalize.css'), 'utf8');
  const elements = await readFile(path.join(ROOT, 'src', 'elements', 'structure.css'), 'utf8');
  const structureRule =
    elements.match(/main,\s*article,[\s\S]*?display:\s*block;\s*\}/)?.[0] || '';

  check(
    'reset cannot outrank defaults',
    reset.includes(':where(button)') &&
      reset.includes(':where(a)') &&
      reset.includes(':where(input, button, textarea, select)') &&
      !/^\s*button\s*\{/m.test(reset) &&
      !/^\s*a\s*\{/m.test(reset)
  );
  check('closed dialogs are not force-displayed', !/\bdialog\b/.test(structureRule));

  const fieldDefault = full.indexOf('.inj-field-error {');
  const fieldState = full.indexOf('.inj-field:has([aria-invalid="true"]) .inj-field-error {');
  check('field error state follows component default', fieldDefault !== -1 && fieldState > fieldDefault);
  check('open details rotates its marker', full.includes('details[open] > summary::before'));
  check('kbd keeps readable contrast', /kbd\s*\{[^}]*color:\s*var\(--inj-color-fg\)/s.test(full));
  check(
    'multi-select suppresses select arrow',
    /select\[multiple\][^{]*\{[^}]*background-image:\s*none/s.test(full)
  );

  check(
    'all five responsive breakpoints',
    [640, 768, 1024, 1280, 1536].every((width) => full.includes(`min-width:${width}px`))
  );
  check('coarse-pointer target sizing', full.includes('(pointer: coarse)'));
  check('responsive type utilities', full.includes('.inj-md-text-lg'));
  check('responsive min/max sizing', full.includes('.inj-md-max-w-prose') && full.includes('.inj-md-min-h-screen'));

  const keyframes = (full.match(/@keyframes\s+inj-/g) || []).length;
  check(`keyframes >= 100 (${keyframes})`, keyframes >= 100);

  const animationNames = stats.animations || [];
  const missingHelpers = animationNames
    .filter((name) => !name.startsWith('scroll-'))
    .filter((name) => !full.includes(`.inj-anim-${name}{`) && !full.includes(`.inj-anim-${name} {`));
  check('every keyframe has a helper class', missingHelpers.length === 0, missingHelpers.join(', '));

  check('reduced motion support', full.includes('prefers-reduced-motion: reduce'));
  check('reduced motion disables helpers', full.includes('[class*="inj-anim-"]'));
  check('focus-visible support', full.includes(':focus-visible'));
  check('forced-colors support', full.includes('forced-colors: active'));
  check('print stylesheet', full.includes('@media print'));
  check('RTL support', full.includes('[dir="rtl"]'));
  check('container queries', full.includes('@container'));
  check('44px target size token', full.includes('--inj-target-size: 2.75rem'));
  check('cascade layers used', full.includes('@layer injecsia.tokens'));
  check('no unresolved @import in dist', !full.includes('@import'));
  check('no obvious calc minification bug', !/calc\([^)]*[0-9a-z%]-[0-9]/i.test(min) || !min.includes('calc(100%-'));

  const core = stats.files.find((file) => file.name === 'injecsia.core.css');
  const fullFile = stats.files.find((file) => file.name === 'injecsia.css');
  const utilities = stats.files.find((file) => file.name === 'injecsia.utilities.css');
  const animations = stats.files.find((file) => file.name === 'injecsia.animations.css');

  if (core) {
    check(`core gzip <= 15 KB (${kb(core.gzip)})`, core.gzip <= 15 * 1024);
    info.push(`core: ${kb(core.raw)} raw / ${kb(core.gzip)} gzip`);
  }

  if (fullFile) {
    check(`full gzip <= 50 KB (${kb(fullFile.gzip)})`, fullFile.gzip <= 50 * 1024);
    info.push(`full: ${kb(fullFile.raw)} raw / ${kb(fullFile.gzip)} gzip`);
  }

  if (core && utilities) {
    const combined = stats.corePlusUtilitiesGzip;
    check(`core + utilities gzip <= 30 KB (${kb(combined)})`, combined <= 30 * 1024);
    info.push(`core + utilities: ${kb(combined)} gzip`);
  }

  if (utilities) info.push(`utilities: ${kb(utilities.raw)} raw / ${kb(utilities.gzip)} gzip`);
  if (animations) info.push(`animations: ${kb(animations.raw)} raw / ${kb(animations.gzip)} gzip`);

  check(`utility/component classes >= 1000 (${stats.classes})`, stats.classes >= 1000);
  check(`animations >= 100 (${stats.keyframes})`, stats.keyframes >= 100);

  let failed = 0;
  for (const item of checks) {
    if (!item.ok) failed += 1;
    const mark = item.ok ? 'PASS' : 'FAIL';
    console.log(`${mark}  ${item.name}${item.detail ? ` — ${item.detail}` : ''}`);
  }

  console.log('');
  for (const line of info) console.log(`      ${line}`);
  console.log('');
  console.log(
    failed === 0
      ? `All ${checks.length} checks passed.`
      : `${failed} of ${checks.length} checks failed.`
  );

  if (failed > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
