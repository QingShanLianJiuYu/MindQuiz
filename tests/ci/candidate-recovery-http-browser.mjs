import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { startCandidateArtifact } from '../../scripts/serve-candidate-artifact.mjs';
import { observeArtifactTraffic } from './product-browser.mjs';

assert.equal(process.argv.length, 3, 'Usage: node tests/ci/candidate-recovery-http-browser.mjs <candidate artifact>');
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { webkit } = requireBrowser('playwright');
const artifact = await startCandidateArtifact({ root: resolve(process.argv[2]) });
const directory = '/candidate/';
const stylesheet = '/css/product-candidate.css';
const responses = [];
let unavailable = true;
let finishDelay;
const delay = new Promise(resolve => { finishDelay = resolve; });
let requestSeen;
const heldStylesheet = new Promise(resolve => { requestSeen = resolve; });

// Use real HTTP instead of browser interception to preserve the native resource cache.
const fixture = createServer(async (request, response) => {
  const path = new URL(request.url, artifact.origin).pathname;
  if (unavailable && path === stylesheet) {
    requestSeen();
    await delay;
    responses.push([path, 503]);
    response.writeHead(503, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' });
    response.end('Temporary stylesheet failure');
    return;
  }
  try {
    const upstream = await fetch(artifact.origin + request.url, { method: request.method, redirect: 'manual' });
    responses.push([path, upstream.status]);
    response.writeHead(upstream.status, Object.fromEntries(upstream.headers));
    response.end(Buffer.from(await upstream.arrayBuffer()));
  } catch (error) {
    console.error(error);
    response.writeHead(502).end();
  }
});

let browser;
try {
  fixture.listen(0, '127.0.0.1');
  await once(fixture, 'listening');
  const origin = `http://127.0.0.1:${fixture.address().port}`;
  browser = await webkit.launch({ headless: true, executablePath: process.env.MQ_WEBKIT_EXECUTABLE });
  const context = await browser.newContext({ viewport: { width: 320, height: 600 }, isMobile: true, hasTouch: true });
  const verifyTraffic = observeArtifactTraffic(context, { origin, manifest: artifact.manifest });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  const retry = page.getByRole('link', { name: '刷新页面' });
  let geometry;
  try {
    await Promise.all([
      page.waitForRequest(request => new URL(request.url()).pathname === stylesheet),
      page.goto(origin + directory, { waitUntil: 'commit' }),
    ]);
    await heldStylesheet;
    const brand = page.getByRole('heading', { name: 'MindQuiz 心测' });
    await brand.waitFor();
    geometry = await brand.evaluate(node => ({
      width: node.clientWidth, scrollWidth: node.scrollWidth,
      height: node.getBoundingClientRect().height, lineHeight: Number.parseFloat(getComputedStyle(node).lineHeight),
    }));
    assert.ok(geometry.scrollWidth <= geometry.width + 1 && geometry.height <= geometry.lineHeight + 1);
    assert.ok(await retry.evaluate(node => node.getBoundingClientRect().bottom <= innerHeight));
  } finally {
    finishDelay();
  }

  await page.getByRole('heading', { name: '候选体验未能加载' }).waitFor();
  assert.ok(responses.some(([path, status]) => path === stylesheet && status === 503));
  unavailable = false;
  await retry.tap();
  const cards = page.locator('.mq-test[data-test-id]');
  await cards.nth(4).waitFor();
  assert.deepEqual(await cards.evaluateAll(items => items.map(item => item.dataset.testId)), artifact.manifest.testIds);
  assert.equal(responses.filter(([path, status]) => path === directory && status === 200).length, 2);
  assert.ok(responses.some(([path, status]) => path === stylesheet && status === 200));
  assert.deepEqual(pageErrors, []);
  console.log(JSON.stringify({
    check: 'WebKit real 503 and touch recovery', browser: browser.version(), viewport: [320, 600], geometry,
    responses: responses.filter(([path]) => [directory, stylesheet].includes(path)), ...await verifyTraffic(),
  }));
} catch (error) {
  console.error(JSON.stringify({ responses }));
  throw error;
} finally {
  try {
    await browser?.close();
  } finally {
    const closed = once(fixture, 'close');
    fixture.close();
    await closed;
    await artifact.close();
  }
}
