#!/usr/bin/env node
/**
 * Takes the README's screenshots of FireHouse's public pages (docs/images/) from the
 * local WordPress (docker-compose.yml; BASE_URL, default http://localhost:8090), at
 * 1280 pixels wide, light, with motion reduced.
 *
 *   node scripts/readme-screenshots.mjs
 *
 * Each is cropped to the FireHouse area, so GSL's header and footer are left out. The
 * pages are public and show only what the site publishes. It doesn't wait for every
 * request to finish: GSL's theme asks the local copy for images it doesn't have, outside
 * the crop. It waits for the fonts, and a little longer on the landing page so the map's
 * tiles (from Esri) settle, so the map can differ a little between runs.
 *
 * Images are WebP, encoded by the browser at QUALITY, as scripts/help-screenshots.mjs
 * does. The README's screenshots of the dashboard are the FireHouse guide's
 * (wp-content/plugins/firehouse/help/images/), which that script takes.
 *
 * It drives a browser already installed on the machine (Edge by default; set
 * REFERENCE_BROWSER=chrome for Chrome), as scripts/capture-reference.mjs does.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(ROOT, 'docs/images');
const BASE = (process.env.BASE_URL ?? 'http://localhost:8090').replace(/\/$/, '');
const BROWSER = process.env.REFERENCE_BROWSER === 'chrome' ? 'chrome' : 'msedge';
const QUALITY = 0.82;

const PROJECT = 'california-tribal-advisors-share-contemporary-environmental';
const TOPIC = 'warning';

/**
 * `top` is where the crop starts (the FireHouse bar) and `height` how far it runs;
 * `element` crops to one element instead, with a margin of the page's background.
 */
const SHOTS = [
  { name: 'landing', path: '/firehouse/', top: '.fh-header', height: 820 },
  { name: 'coverage-map', path: '/firehouse/', element: '.fh-coverage-section' },
  { name: 'explorer', path: '/firehouse/projects/', top: '.fh-header', height: 900 },
  { name: 'project', path: `/firehouse/projects/${PROJECT}/`, top: '.fh-header', height: 760 },
  { name: 'topic', path: `/firehouse/topics/${TOPIC}/`, top: '.fh-header', height: 900 },
];

async function webp(page, png) {
  const data = await page.evaluate(
    async ([src, quality]) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      canvas.getContext('2d').drawImage(image, 0, 0);
      return canvas.toDataURL('image/webp', quality);
    },
    [`data:image/png;base64,${png.toString('base64')}`, QUALITY],
  );
  if (!data.startsWith('data:image/webp')) throw new Error('the browser did not encode WebP');
  return Buffer.from(data.slice(data.indexOf(',') + 1), 'base64');
}

async function clip(page, shot) {
  const scrollY = await page.evaluate(() => window.scrollY);
  if (shot.element) {
    const box = await page.locator(shot.element).first().boundingBox();
    if (!box) throw new Error(`${shot.element} isn't on ${shot.path}`);
    const margin = 16;
    return {
      x: Math.max(0, box.x - margin),
      y: Math.max(0, box.y + scrollY - margin),
      width: box.width + 2 * margin,
      height: box.height + 2 * margin,
    };
  }
  const box = await page.locator(shot.top).first().boundingBox();
  if (!box) throw new Error(`${shot.top} isn't on ${shot.path}`);
  const full = await page.evaluate(() => document.documentElement.scrollHeight);
  const y = box.y + scrollY;
  return { x: 0, y, width: 1280, height: Math.min(shot.height, full - y) };
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: BROWSER });
  try {
    const context = await browser.newContext({
      // Taller than any crop, so the page's fixed backdrop runs the whole way down.
      viewport: { width: 1280, height: 1400 },
      reducedMotion: 'reduce',
      colorScheme: 'light',
    });
    const page = await context.newPage();
    for (const shot of SHOTS) {
      await page.goto(`${BASE}${shot.path}`, { waitUntil: 'domcontentloaded' });
      await page.locator('.fh-app main').first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(shot.path === '/firehouse/' ? 2500 : 500);
      const png = await page.screenshot({ fullPage: true, clip: await clip(page, shot) });
      writeFileSync(resolve(OUT, `${shot.name}.webp`), await webp(page, png));
      console.log(`docs/images/${shot.name}.webp`);
    }
  } finally {
    await browser.close();
  }
}

await main();
