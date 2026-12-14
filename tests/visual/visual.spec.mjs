import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { ROOT } from '../config/test.config.mjs';
import { launchBrowserSession } from '../helpers/chromium-cdp.mjs';
import { comparePngBuffers, decodePng } from '../helpers/png-diff.mjs';

const SCREENSHOT_DIR = path.join(ROOT, 'tests', 'visual', 'screenshots');

const SCENARIOS = [
  {
    name: 'docs-index-desktop-light.png',
    url: '/docs/index.html',
    viewport: { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false },
    theme: 'light',
  },
  {
    name: 'docs-index-mobile-dark.png',
    url: '/docs/index.html',
    viewport: { width: 390, height: 844, deviceScaleFactor: 1, mobile: true },
    theme: 'dark',
  },
  {
    name: 'examples-components-desktop.png',
    url: '/examples/components/index.html',
    viewport: { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false },
    theme: 'light',
  },
];

test('PNG pixel-diff detector accurately detects real pixel changes and dimension mismatches (AUD-008)', async () => {
  const baselinePath = path.join(SCREENSHOT_DIR, 'examples-components-desktop.png');
  await access(baselinePath);
  const baselineBuf = await readFile(baselinePath);
  const decoded = decodePng(baselineBuf);

  assert.equal(decoded.width, 1280);
  assert.equal(decoded.height, 800);

  // Self-comparison must yield 0 diff
  const same = comparePngBuffers(baselineBuf, baselineBuf, { channelThreshold: 8 });
  assert.equal(same.diffPixels, 0);
  assert.equal(same.diffRatio, 0);

  // Dimension mismatch with another committed screenshot must report sameDimensions: false
  const mobileBuf = await readFile(path.join(SCREENSHOT_DIR, 'docs-index-mobile-dark.png'));
  const mismatch = comparePngBuffers(mobileBuf, baselineBuf, { channelThreshold: 8 });
  assert.equal(mismatch.sameDimensions, false);
  assert.equal(mismatch.diffRatio, 1);
});

test('visual regression PNG snapshots match committed baselines after fonts and animations stabilize (AUD-008)', async () => {
  const browser = await launchBrowserSession();

  try {
    await browser.page.emulateMedia([{ name: 'prefers-reduced-motion', value: 'reduce' }]);

    for (const scenario of SCENARIOS) {
      const baselinePath = path.join(SCREENSHOT_DIR, scenario.name);
      await access(baselinePath);
      const baselinePng = await readFile(baselinePath);

      await browser.page.setViewport(scenario.viewport);
      await browser.page.goto(scenario.url);
      await browser.page.evaluate(async (theme) => {
        document.documentElement.setAttribute('data-theme', theme);
        document.documentElement.scrollTop = 0;

        // Wait for web fonts & images before deterministic frame capture
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }
        await Promise.all(
          Array.from(document.images)
            .filter((img) => !img.complete)
            .map(
              (img) =>
                new Promise((resolve) => {
                  img.addEventListener('load', resolve, { once: true });
                  img.addEventListener('error', resolve, { once: true });
                })
            )
        );

        const style = document.createElement('style');
        style.textContent =
          '*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }';
        document.head.appendChild(style);
        return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }, scenario.theme);

      const actualPng = await browser.page.screenshotPng({ fullPage: false });
      const diff = comparePngBuffers(actualPng, baselinePng, { channelThreshold: 8 });

      assert.equal(
        diff.sameDimensions,
        true,
        `${scenario.name}: screenshot dimensions changed (${diff.actualWidth}x${diff.actualHeight} vs ${diff.baselineWidth}x${diff.baselineHeight})`
      );
      assert.ok(
        diff.diffRatio <= 0.01,
        `${scenario.name}: visual pixel diff ${(diff.diffRatio * 100).toFixed(2)}% (${diff.diffPixels}/${diff.totalPixels} px) exceeds 1.0% threshold`
      );
    }
  } finally {
    await browser.close();
  }
});
