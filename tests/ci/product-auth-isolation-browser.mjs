import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { startProductCandidate } from '../../scripts/serve-product-candidate.mjs';

const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium } = requireBrowser('playwright');
const site = await startProductCandidate({ enableResearch: true });
let browser;

async function deliverSignal(page, signal) {
  await page.evaluate(async name => {
    if (name === 'pageshow') window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    if (name === 'storage') {
      window.dispatchEvent(new StorageEvent('storage', { key: 'quiz_site_session_signal', newValue: 'local-qa' }));
    }
    if (name === 'account-mismatch') window.dispatchEvent(new Event('auth-account-mismatch'));
    if (name === 'broadcast') {
      const receiver = new BroadcastChannel('mindquiz-session');
      const sender = new BroadcastChannel('mindquiz-session');
      try {
        const delivered = new Promise(done => receiver.addEventListener('message', done, { once: true }));
        sender.postMessage('session-changed');
        await delivered;
      } finally {
        receiver.close();
        sender.close();
      }
    }
  }, signal);
}

try {
  browser = await chromium.launch({ headless: true, executablePath: process.env.MQ_CHROMIUM_EXECUTABLE });
  for (const [signal, initialized] of [
    ['pageshow', false], ['broadcast', false], ['storage', false], ['account-mismatch', false], ['pageshow', true],
  ]) {
    const context = await browser.newContext();
    try {
      const page = await context.newPage();
      const requests = [];
      if (signal === 'storage') await page.addInitScript(() => { window.BroadcastChannel = undefined; });
      page.on('request', request => {
        const path = new URL(request.url()).pathname;
        if (path.startsWith('/api/')) requests.push({ method: request.method(), path });
      });
      await page.route('**/*', route => new URL(route.request().url()).origin === site.origin
        ? route.continue() : route.abort());
      assert.equal((await page.goto(site.researchUrl)).status(), 200);
      await page.locator('#modal-content [data-action="start-test"]').waitFor();
      assert.deepEqual(requests, []);
      const profileRead = { method: 'GET', path: '/api/user/me' };
      if (initialized) {
        await page.evaluate(async () => {
          const { initAuth } = await import('/js/auth.js');
          await initAuth();
        });
        assert.deepEqual(requests, [profileRead]);
        const response = page.waitForResponse(result => new URL(result.url()).pathname === profileRead.path);
        await deliverSignal(page, signal);
        await response;
      } else {
        await deliverSignal(page, signal);
        await page.waitForTimeout(150);
      }
      assert.deepEqual(requests, initialized ? [profileRead, profileRead] : []);
      console.log(JSON.stringify({ check: 'account signal respects session initialization', signal, initialized,
        profileReads: requests.length, result: 'pass' }));
    } finally {
      await context.close();
    }
  }
} finally {
  await browser?.close();
  await site.close();
}
