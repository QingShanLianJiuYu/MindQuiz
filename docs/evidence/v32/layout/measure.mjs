import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const checkout = process.env.MQ_LAYOUT_CHECKOUT;
const servePath = checkout
  ? pathToFileURL(join(resolve(checkout), 'scripts/serve-internal-candidate.mjs'))
  : new URL('./source/scripts/serve-internal-candidate.mjs', import.meta.url);
const { startInternalCandidate } = await import(servePath.href);

const require = createRequire(join(process.env.QA_BROWSER_DIR, 'package.json'));
const { chromium } = require('playwright');
const browser = await chromium.launch({ executablePath: process.env.MQ_CHROMIUM_EXECUTABLE, headless: true });
const roots = process.env.MQ_LAYOUT_ARTIFACTS ?? fileURLToPath(new URL('./artifacts/', import.meta.url));
const artifacts = {
  v31: process.env.MQ_LAYOUT_V31_ARTIFACT ?? join(roots, 'v31'),
  v32: process.env.MQ_LAYOUT_V32_ARTIFACT ?? join(roots, 'v32'),
};
const repeat = Number(process.env.MQ_REPETITIONS || 3);
const requestedViewport = process.env.MQ_LAYOUT_VIEWPORT;
assert.ok(requestedViewport == null || /^\d{3,4}x\d{3,4}$/.test(requestedViewport));
const [width, height] = requestedViewport
  ? requestedViewport.split('x').map(Number)
  : process.env.MQ_LAYOUT_DESKTOP === '1' ? [1440, 900] : [375, 812];
const viewport = { width, height };
const network = { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 90000 };
const slowdown = 4;
const sites = {};
console.log(JSON.stringify({ type: 'conditions', baseline: 'fb396c2d4b7bcafbe05ce4e63d31afe762bcce2f',
  candidate: process.env.MQ_LAYOUT_CANDIDATE_SOURCE ?? 'same exact baseline plus stableBootExtension', viewport, chromium: browser.version(), node: process.version,
  deviceScaleFactor: 1, cpuSlowdown: slowdown, repeat, network }));

function clsOf(shifts) {
  let largest = 0;
  let start = -Infinity;
  let previous = -Infinity;
  let value = 0;
  for (const entry of shifts.filter(shift => !shift.hadRecentInput)) {
    if (entry.time - start >= 5000 || entry.time - previous >= 1000) {
      start = entry.time;
      value = 0;
    }
    previous = entry.time;
    value += entry.value;
    largest = Math.max(largest, value);
  }
  return largest;
}

try {
  for (const profile of ['v31', 'v32']) sites[profile] = await startInternalCandidate(artifacts[profile], { profile });
  for (let run = 1; run <= repeat; run += 1) {
    // Alternate the within-pair order to reduce system-warmup bias.
    for (const profile of run % 2 ? ['v31', 'v32'] : ['v32', 'v31']) {
      const site = sites[profile];
      const mobile = viewport.width < 500;
      const context = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1, reducedMotion: 'reduce' });
      try {
        const page = await context.newPage();
        const errors = [];
        const requests = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('request', request => requests.push([request.method(), new URL(request.url())]));
        const cdp = await context.newCDPSession(page);
        await cdp.send('Network.enable');
        await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
        await cdp.send('Network.emulateNetworkConditions', network);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: slowdown });
        await page.addInitScript(() => {
          window.mq23 = { supported: PerformanceObserver.supportedEntryTypes.includes('layout-shift'), shifts: [], paintedArt: {}, frames: [] };
          const snap = window.mq23;
          const rect = value => [value.x, value.y, value.width, value.height];
          const tag = node => node && (node.id ? '#' + node.id :
            (node.dataset?.testId ?? node.dataset?.internalPractice ?? node.className ?? node.nodeName));
          new PerformanceObserver(list => {
            for (const entry of list.getEntries()) snap.shifts.push({
              time: entry.startTime, value: entry.value, hadRecentInput: entry.hadRecentInput,
              sources: entry.sources.map(item => ({ node: tag(item.node), before: rect(item.previousRect), after: rect(item.currentRect) })),
            });
          }).observe({ type: 'layout-shift', buffered: true });
          document.addEventListener('load', event => {
            const art = event.target;
            if (!(art instanceof HTMLImageElement) || !art.closest('#test-cards-grid .mq-card-art')) return;
            const card = art.closest('.mq-test');
            const id = card.dataset.testId ?? card.dataset.internalPractice;
            requestAnimationFrame(() => requestAnimationFrame(() => { snap.paintedArt[id] = Math.round(performance.now()); }));
          }, true);
          let previous;
          function frame() {
            const boot = document.getElementById('mq-candidate-boot');
            const product = document.body?.classList.contains('mq-product');
            const grouped = Boolean(document.querySelector('.mq-catalog-topics'));
            const state = boot ? product ? 'mounted-but-loading' : 'loading' : grouped ? 'ready' : 'document';
            if (state !== previous) {
              const watched = ['#mq-candidate-boot', 'body > nav', '.mq-hero h1', '#tests-section h2', '.mq-card-art'];
              snap.frames.push({ state, time: Math.round(performance.now()),
                rectangles: Object.fromEntries(watched.map(selector => [selector,
                  document.querySelector(selector) ? rect(document.querySelector(selector).getBoundingClientRect()) : null])),
              });
              previous = state;
            }
            if (state !== 'ready') requestAnimationFrame(frame);
          }
          requestAnimationFrame(frame);
        });
        const response = await page.goto(site.origin + '/candidate/', { waitUntil: 'domcontentloaded' });
        assert.equal(response?.status(), 200);
        await page.waitForFunction(() => window.mq23?.frames.some(frame => frame.state === 'ready'));
        const ready = await page.evaluate(() => ({
          time: window.mq23.frames.find(frame => frame.state === 'ready').time,
          images: [...document.querySelectorAll('#test-cards-grid .mq-card-art')].map(art => {
            const box = art.getBoundingClientRect();
            return [box.top, box.width, box.height];
          }),
        }));
        await page.waitForLoadState('networkidle');
        await page.waitForFunction(() => {
          const inView = [...document.querySelectorAll('#test-cards-grid .mq-card-art')].filter(art => {
            const box = art.getBoundingClientRect();
            return box.top < innerHeight && box.bottom > 0;
          });
          return inView.length > 0 && inView.every(art => {
            const card = art.closest('.mq-test');
            const id = card.dataset.testId ?? card.dataset.internalPractice;
            return art.querySelector('img')?.naturalWidth > 0 && window.mq23.paintedArt[id] > 0;
          });
        });
        const data = await page.evaluate(() => {
          const imageData = [...document.querySelectorAll('#test-cards-grid .mq-card-art')].map(art => {
            const card = art.closest('.mq-test');
            const id = card.dataset.testId ?? card.dataset.internalPractice;
            const image = art.querySelector('img');
            const bounds = art.getBoundingClientRect();
            return { id, visible: bounds.top < innerHeight && bounds.bottom > 0,
              loaded: image?.naturalWidth > 0, highPriority: image?.fetchPriority === 'high',
              geometry: [bounds.top, bounds.width, bounds.height] };
          });
          const resources = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')];
          const images = resources.filter(entry => entry.initiatorType === 'img' && entry.name.endsWith('.webp'));
          const sum = rows => rows.reduce((total, row) => total + row.encodedBodySize, 0);
          return { ...window.mq23, imageData, requests: resources.length, encodedBodyBytes: sum(resources), imageRequests: images.length,
            imageBytes: sum(images), fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime };
        });
        assert.equal(data.supported, true);
        assert.equal(data.imageData.length, 12);
        assert.deepEqual(data.imageData.map(art => art.geometry), ready.images);
        assert.deepEqual(errors, []);
        assert.ok(requests.every(([method, url]) => method === 'GET' && url.origin === site.origin && !url.pathname.startsWith('/api/')));
        const visible = data.imageData.filter(art => art.visible);
        assert.ok(visible.length && visible.every(art => art.loaded && data.paintedArt[art.id] > 0),
          JSON.stringify({ profile, visible, imageRequests: data.imageRequests, paintedArt: data.paintedArt }));
        const cls = clsOf(data.shifts);
        const unwindowedShiftSum = data.shifts.filter(entry => !entry.hadRecentInput)
          .reduce((total, entry) => total + entry.value, 0);
        const sumBeforeReady = data.shifts.filter(entry => !entry.hadRecentInput && entry.time <= ready.time)
          .reduce((total, entry) => total + entry.value, 0);
        console.log(JSON.stringify({ type: 'sample', profile, run, renderedCards: 12, readyMs: ready.time, cls, unwindowedShiftSum, sumBeforeReady,
          visibleArt: visible.map(art => art.id), readyAllVisibleArtMs: Math.max(...visible.map(art => data.paintedArt[art.id])),
          onlyOwnRequests: true, ...data }));
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
  for (const site of Object.values(sites)) await site.close();
}
