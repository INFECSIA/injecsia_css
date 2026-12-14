import test from 'node:test';
import assert from 'node:assert/strict';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ROOT } from '../config/test.config.mjs';
import { launchBrowserSession } from '../helpers/chromium-cdp.mjs';
import { comparePngBuffers } from '../helpers/png-diff.mjs';

const SCREENSHOT_DIR = path.join(ROOT, 'tests', 'visual', 'screenshots');
const UPDATE_BASELINES = process.env.UPDATE_VISUAL_BASELINES === '1';

const SCENARIOS = [
  {
    name: 'docs-index-desktop-light.png',
    url: '/docs/index.html',
    viewport: { width: 1280, height: 800, mobile: false },
    theme: 'light',
  },
  {
    name: 'docs-index-mobile-dark.png',
    url: '/docs/index.html',
    viewport: { width: 390, height: 844, mobile: true },
    theme: 'dark',
  },
  {
    name: 'examples-components-desktop.png',
    url: '/examples/components/index.html',
    viewport: { width: 1280, height: 800, mobile: false },
    theme: 'light',
  },
];

test('visual regression PNG snapshots match committed baselines within pixel threshold', async () => {
  await mkdir(SCREENSHOT_DIR, { recursive: true });
  const browser = await launchBrowserSession();

  try {
    // Pause animations globally via prefers-reduced-motion so PNG captures are 100% deterministic
    await browser.page.emulateMedia([{ name: 'prefers-reduced-motion', value: 'reduce' }]);

    for (const scenario of SCENARIOS) {
      await browser.page.setViewport(scenario.viewport);
      await browser.page.goto(scenario.url);
      await browser.page.evaluate((theme) => {
        document.documentElement.setAttribute('data-theme', theme);
        document.documentElement.scrollTop = 0;
        // Disable smooth scrolling and CSS transitions for deterministic snapshot framing
        const style = document.createElement('style');
        style.textContent = '*, *::before, *::after { transition: none !important; caret-color: transparent !important; }';
        document.head.appendChild(style);
      }, scenario.theme);

      const actualPng = await browser.page.screenshotPng({ fullPage: false });
      const baselinePath = path.join(SCREENSHOT_DIR, scenario.name);

      if (UPDATE_BASELINES) {
        await writeFile(baselinePath, actualPng);
        continue;
      }

      await access(baselinePath);
      const baselinePng = await readFile(baselinePath);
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
