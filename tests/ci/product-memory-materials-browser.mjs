import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { buildInternalCandidate, verifyInternalCandidate } from '../../scripts/build-internal-candidate.mjs';
import { memoryMaterialsExtension } from '../../scripts/internal-candidate/memory-materials-extension.mjs';
import { startInternalCandidate } from '../../scripts/serve-internal-candidate.mjs';

const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const memoryPath = '/candidate/research/sequence-memory/';
const keyFile = new URL('../../docs/evidence/rc12/memory-materials/answer-key.json', import.meta.url);
const { sets } = JSON.parse(await readFile(keyFile, 'utf8'));
const evidence = process.env.MQ_MEMORY_MATERIAL_EVIDENCE_DIR;

async function startDescriptorFixture() {
  const scratch = await mkdtemp(join(tmpdir(), 'mindquiz-memory-modes-'));
  const root = join(scratch, 'verified-base');
  try {
    await buildInternalCandidate(root);
    const { files } = await verifyInternalCandidate(root);
    for (const path of memoryMaterialsExtension.sourceFiles) {
      files.set(path, await readFile(new URL('../../' + path, import.meta.url)));
    }
    memoryMaterialsExtension.adaptFiles(files);
    const headers = {
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'",
    };
    const mediaTypes = {
      '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html',
      '.webp': 'image/webp', '.svg': 'image/svg+xml',
    };
    const server = createServer((req, res) => {
      const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
      const file = pathname === memoryPath || pathname === '/candidate/'
        ? pathname.slice(1) + 'index.html' : pathname.slice(1);
      const body = req.method === 'GET' ? files.get(file) : null;
      res.writeHead(body ? 200 : 404, { ...headers, 'Content-Type': mediaTypes[extname(file)] || 'text/plain' });
      res.end(body);
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    return {
      origin: 'http://127.0.0.1:' + server.address().port,
      close: async () => {
        await new Promise((done, fail) => server.close(error => error ? fail(error) : done()));
        await rm(scratch, { recursive: true, force: true });
      },
    };
  } catch (error) {
    await rm(scratch, { recursive: true, force: true });
    throw error;
  }
}

const artifact = process.argv[2];
const site = artifact
  ? await startInternalCandidate(resolve(artifact), { profile: 'v3' })
  : await startDescriptorFixture();
const browser = await engine.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
if (evidence) await mkdir(evidence, { recursive: true });

function record(check, details) {
  console.log(JSON.stringify({ check, engine: engine.name(), productArtifact: Boolean(artifact), ...details }));
}

async function capture(page, view, name) {
  if (evidence) await page.screenshot({ path: join(evidence, engine.name() + '-' + view + '-' + name + '.png'), animations: 'disabled' });
}

const root = page => page.locator('main[data-memory-research]');
const control = (page, name) => root(page).locator(`[data-action="memory-${name}"]`).first();
const digits = (page, selector) => root(page).locator(selector + ' [data-memory-value]').allTextContents().then(values => values.join(''));
const marker = page => root(page).locator('[data-memory-material-id]');

async function stage(page, phase) {
  await page.locator(`main[data-memory-stage="${phase}"]`).waitFor();
}

async function assertMaterial(page, id, mode) {
  assert.equal(await marker(page).getAttribute('data-memory-material-id'), id);
  assert.equal(await marker(page).getAttribute('data-memory-material-mode'), mode);
}

async function exercise(page, key, mode, input) {
  for (const [index, answer] of key.answers.entries()) {
    await stage(page, 'study');
    await assertMaterial(page, key.id, mode);
    assert.equal(await digits(page, '[data-memory-stimulus]'), key.targets[index]);
    const cover = control(page, 'cover');
    if (input.repeatCover && index === 0) {
      await cover.scrollIntoViewIfNeeded();
      const box = await cover.boundingBox();
      const point = [box.x + box.width / 2, box.y + box.height / 2];
      await page.touchscreen.tap(...point);
      await page.touchscreen.tap(...point);
    } else {
      await input(cover);
    }
    await stage(page, 'recall');
    assert.match(await root(page).locator('[data-memory-status]').innerText(), /^已填 0/);
    assert.equal(await root(page).locator('[data-memory-stimulus]').count(), 0);
    assert.equal(await root(page).locator('[data-memory-feedback], [data-memory-exact-rounds]').count(), 0);
    for (const digit of answer) {
      if (input.keyboard) await page.keyboard.press(digit);
      else await input(root(page).locator(`[data-digit="${digit}"]`));
    }
    assert.equal(await digits(page, '[data-memory-positions]'), answer);
    await input(control(page, 'submit'));
    await stage(page, 'feedback');
    const table = root(page).locator('[data-memory-feedback]');
    assert.equal(await table.getAttribute('data-memory-feedback'), key.roundIds[index]);
    const rows = await table.locator('[data-memory-position-match]').evaluateAll(items =>
      items.map(row => [row.children[1].textContent, row.children[2].textContent, row.dataset.memoryPositionMatch]));
    assert.deepEqual(rows.map(row => row[0]).join(''), key.targets[index]);
    assert.deepEqual(rows.map(row => row[1]).join(''), key.answers[index]);
    assert.equal(rows.filter(row => row[2] === 'true').length, key.positionCounts[index]);
    await input(control(page, 'next'));
  }
  await stage(page, 'summary');
  await assertMaterial(page, key.id, mode);
  assert.equal(await root(page).locator('[data-memory-correct-positions]').innerText(), String(key.correctPositions));
  assert.equal(await root(page).locator('[data-memory-exact-rounds]').innerText(), String(key.exactRounds));
  assert.deepEqual(await root(page).locator('[data-memory-review]').evaluateAll(items =>
    items.map(row => row.dataset.memoryReview)), key.roundIds);
  assert.equal(await root(page).locator('[data-action*="share"],[data-action*="save"],input,textarea').count(), 0);
  const report = root(page).locator('.mq-memory-footer details');
  await report.locator('summary').click();
  assert.match(await report.innerText(), /sequence-memory-p03-r04-scoring-v1/);
  if (key.id !== 'SM-ORIGINAL') assert.match(await report.innerText(), new RegExp(key.id.toLowerCase()));
  assert.match(await root(page).innerText(), /每组分数只描述当次作答/);
  assert.equal(new URL(page.url()).search + new URL(page.url()).hash, '');
}

async function run(name, viewport, work) {
  const mobile = name === 'short';
  const context = await browser.newContext({ viewport, hasTouch: mobile, isMobile: mobile, reducedMotion: 'reduce' });
  try {
    const network = [];
    const errors = [];
    const writes = [];
    await context.exposeBinding('recordMemoryWrite', (_source, method) => writes.push(method));
    await context.route('**/*', route => {
      const request = route.request();
      const url = new URL(request.url());
      network.push([url.origin, url.pathname, request.method(), url.search, request.postData()]);
      return url.origin === site.origin ? route.continue() : route.abort();
    });
    await context.addInitScript(() => {
      for (const method of ['setItem', 'removeItem', 'clear']) {
        const original = Storage.prototype[method];
        Storage.prototype[method] = function (...args) {
          void globalThis.recordMemoryWrite(method);
          return Reflect.apply(original, this, args);
        };
      }
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(site.origin + memoryPath);
    await stage(page, 'intro');
    assert.equal(await control(page, 'begin').innerText(), '用原材料复练');
    assert.equal(await control(page, 'new').innerText(), '用新材料练习');
    assert.equal(await root(page).locator('[data-memory-stimulus]').count(), 0);
    assert.equal(await marker(page).count(), 0);
    for (const action of ['begin', 'new']) {
      const bounds = await control(page, action).boundingBox();
      assert.ok(bounds && bounds.y >= 0 && bounds.y + bounds.height <= viewport.height,
        'both material choices must be reachable on the first screen');
    }
    const click = target => mobile ? target.tap() : target.click();
    click.keyboard = !mobile;
    await capture(page, name, 'choices');
    const result = await work(page, click);
    assert.deepEqual(await page.evaluate(async () => ({
      local: Object.entries(localStorage), session: Object.entries(sessionStorage),
      db: await indexedDB.databases(), caches: await caches.keys(),
    })), { local: [], session: [], db: [], caches: [] });
    assert.deepEqual(writes, []);
    assert.deepEqual(await context.cookies(), []);
    assert.deepEqual(errors, []);
    assert.ok(network.some(([, path]) => path.endsWith('/productMemoryMaterials.js')));
    assert.ok(network.every(([origin,path,method,search,body]) =>
      origin === site.origin && !path.startsWith('/api/') && method === 'GET' && search === '' && body === null));
    record(name, { viewport, staticGets: network.length, ...result });
  } finally {
    await context.close();
  }
}

try {
  await run('desktop', { width: 1440, height: 900 }, async (page, click) => {
    await click(control(page, 'begin'));
    await exercise(page, sets[0], 'original', click);
    await click(control(page, 'new'));
    await exercise(page, sets[1], 'new', click);
    await root(page).locator('[data-memory-heading]').scrollIntoViewIfNeeded();
    await capture(page, 'desktop', 'first-new-report');
    await click(control(page, 'restart'));
    await exercise(page, sets[1], 'repeat', click);
    await click(control(page, 'new'));
    await exercise(page, sets[2], 'new', click);
    await click(control(page, 'new'));
    await exercise(page, sets[3], 'new', click);
    assert.equal(await control(page, 'new').count(), 0);
    assert.match(await root(page).innerText(), /新材料都已使用/);
    await click(control(page, 'original'));
    await exercise(page, sets[0], 'original', click);
    assert.equal(await control(page, 'new').count(), 0, 'a fixed-set replay does not rewind the new-material cursor');
    await click(page.getByRole('link', { name: '试试用自己的话复述', exact: true }));
    await page.waitForURL(url => url.pathname === '/candidate/research/study-recall-practice/');
    await page.locator('main[data-study-phase="study"]').waitFor();
    await page.goBack();
    await stage(page, 'intro');
    assert.equal(await root(page).locator('[data-memory-positions], [data-memory-stimulus]').count(), 0);
    return { completed: 6, scores: [20,16,16,0,20,20], newSetsExhausted: true, relatedPracticeAndCleanHistory: true };
  });

  await run('short', { width: 320, height: 600 }, async (page, click) => {
    const newButton = control(page, 'new');
    await click(newButton);
    await stage(page, 'study');
    await assertMaterial(page, sets[1].id, 'new');
    assert.equal(await digits(page, '[data-memory-stimulus]'), sets[1].targets[0]);
    await click(control(page, 'exit'));
    await page.locator('dialog[open]').waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await digits(page, '[data-memory-stimulus]'), sets[1].targets[0]);
    click.repeatCover = true;
    await exercise(page, sets[1], 'new', click);
    await root(page).locator('[data-memory-heading]').scrollIntoViewIfNeeded();
    await capture(page, 'short', 'first-new-report');
    await click(control(page, 'restart'));
    const repeat = { ...sets[1], answers: sets[1].targets, positionCounts: [3, 3, 4, 5, 5], correctPositions: 20, exactRounds: 5 };
    click.repeatCover = false;
    await exercise(page, repeat, 'repeat', click);
    await click(control(page, 'new'));
    await stage(page, 'study');
    await assertMaterial(page, sets[2].id, 'new');
    await click(control(page, 'cover'));
    await click(root(page).locator('[data-digit="1"]'));
    await page.reload();
    await stage(page, 'intro');
    assert.equal(await root(page).locator('[data-memory-positions], [data-memory-stimulus]').count(), 0);
    await click(control(page, 'new'));
    await stage(page, 'study');
    await assertMaterial(page, sets[1].id, 'new');
    await click(control(page, 'exit'));
    await click(page.getByRole('button', { name: '退出并清除', exact: true }));
    await page.waitForURL(url => url.pathname === '/candidate/');
    await page.goBack();
    await stage(page, 'intro');
    assert.equal(await root(page).locator('[data-memory-positions], [data-memory-stimulus]').count(), 0);
    return { completed: 2, touchScores: [16,20], repeatedDigitsRetained: true, samePointDoubleTapDidNotEnterDigits: true,
      cancelKeepsMaterial: true, refreshClearsAttempt: true, backKeepsNoData: true };
  });
} finally {
  await browser.close();
  await site.close();
}
