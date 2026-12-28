import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { get } from 'node:http';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { startProductCandidate } from '../../scripts/serve-product-candidate.mjs';

// Fixed numerical expectations were worked out from CONTENT.md's frozen
// option-weight tables, independently of the tested scoring implementation.
function scoredCase(answers, scores, keys, nearKeys = []) {
  return { answers, scores, keys: [...keys].sort(), nearKeys: [...nearKeys].sort(),
    topScore: Math.max(...Object.values(scores)) };
}

// Independently counted from the frozen SR option-to-direction matrix.
const socialCases = {
  solo: scoredCase('ACBDACD', { solo: 7, familiar: 0, open: 0, mixed: 0 }, ['solo']),
  familiar: scoredCase('BADCCAB', { solo: 0, familiar: 7, open: 0, mixed: 0 }, ['familiar']),
  open: scoredCase('CDABDBA', { solo: 0, familiar: 0, open: 7, mixed: 0 }, ['open']),
  mixed: scoredCase('DBCABDC', { solo: 0, familiar: 0, open: 0, mixed: 7 }, ['mixed']),
  nearOne: scoredCase('ACBAADC', { solo: 4, familiar: 0, open: 0, mixed: 3 }, ['solo'], ['mixed']),
  nearTwo: scoredCase('AAADCCA', { solo: 3, familiar: 2, open: 2, mixed: 0 }, ['solo'], ['familiar', 'open']),
  clearGapTwo: scoredCase('ACBAAAB', { solo: 4, familiar: 2, open: 0, mixed: 1 }, ['solo']),
  mixedByOne: scoredCase('ACBABDC', { solo: 3, familiar: 0, open: 0, mixed: 4 }, ['mixed'], ['solo']),
  exactTie: scoredCase('AADDAAA', { solo: 3, familiar: 3, open: 1, mixed: 0 }, ['solo', 'familiar']),
  tripleTie: scoredCase('AAAACCA', { solo: 2, familiar: 2, open: 2, mixed: 1 }, ['solo', 'familiar', 'open']),
};
// Independently counted from the frozen T option-to-contribution matrix.
const teamCases = {
  framing: scoredCase('AAAAA', { framing: 5, alternatives: 0, verification: 0, coordination: 0, handoff: 0 }, ['framing']),
  alternatives: scoredCase('BBBBB', { framing: 0, alternatives: 5, verification: 0, coordination: 0, handoff: 0 }, ['alternatives']),
  verification: scoredCase('CCCCC', { framing: 0, alternatives: 0, verification: 5, coordination: 0, handoff: 0 }, ['verification']),
  coordination: scoredCase('DDDDD', { framing: 0, alternatives: 0, verification: 0, coordination: 5, handoff: 0 }, ['coordination']),
  handoff: scoredCase('EEEEE', { framing: 0, alternatives: 0, verification: 0, coordination: 0, handoff: 5 }, ['handoff']),
  clearGapTwo: scoredCase('AAABC', { framing: 3, alternatives: 1, verification: 1, coordination: 0, handoff: 0 }, ['framing']),
  nearOne: scoredCase('AAABB', { framing: 3, alternatives: 2, verification: 0, coordination: 0, handoff: 0 }, ['framing'], ['alternatives']),
  nearThree: scoredCase('AABCD', { framing: 2, alternatives: 1, verification: 1, coordination: 1, handoff: 0 },
    ['framing'], ['alternatives', 'verification', 'coordination']),
  handoffByOne: scoredCase('EEABC', { framing: 1, alternatives: 1, verification: 1, coordination: 0, handoff: 2 },
    ['handoff'], ['framing', 'alternatives', 'verification']),
  exactTie: scoredCase('AABBC', { framing: 2, alternatives: 2, verification: 1, coordination: 0, handoff: 0 }, ['framing', 'alternatives']),
  firstOptionsTie: scoredCase('ACEBD', { framing: 1, alternatives: 1, verification: 1, coordination: 1, handoff: 1 },
    ['framing', 'alternatives', 'verification', 'coordination', 'handoff']),
};
const fixtures = {
  'spirit-animal': {
    prefix: 'A',
    ordinary: { answers: 'AAAAAAAAAA', keys: ['owl'], topScore: 10 },
    extreme: { answers: 'DDDDDDDDDD', keys: ['bear'], topScore: 9 },
    tie: { answers: 'AAAAAAAACB', keys: ['dolphin', 'lion', 'owl'], topScore: 8 },
    modified: { answers: 'BAAAAAAAAA', keys: ['lion'], topScore: 12 },
  },
  'communication-style': {
    prefix: 'C',
    ordinary: { answers: 'AAAAAA', keys: ['direct'], topScore: 8 },
    extreme: { answers: 'DDDDDD', keys: ['analytical', 'direct'], topScore: 8 },
    tie: { answers: 'AAAAAB', keys: ['amiable', 'direct', 'expressive'], topScore: 7 },
    modified: { answers: 'BAAAAA', keys: ['analytical'], topScore: 9 },
  },
  'happiness-source': {
    prefix: 'H',
    ordinary: { answers: 'AAAAAA', keys: ['relational'], topScore: 18 },
    extreme: { answers: 'DDDDDD', keys: ['serenity'], topScore: 18 },
    tie: { answers: 'AAABBB', keys: ['achievement', 'relational'], topScore: 9 },
    modified: { answers: 'BAAAAA', keys: ['relational'], topScore: 15 },
  },
  'ei-person': {
    prefix: 'SR',
    ordinary: socialCases.solo,
    extreme: socialCases.open,
    tie: socialCases.exactTie,
    short: socialCases.mixed,
    modified: socialCases.familiar,
    shareAndSaveOutcome: 'near-two',
    otherOutcomes: {
      'near-one': socialCases.nearOne,
      'near-two': socialCases.nearTwo,
      'clear-gap-two': socialCases.clearGapTwo,
      'mixed-by-one': socialCases.mixedByOne,
      'three-way-tie': socialCases.tripleTie,
    },
  },
  'meeting-role': {
    prefix: 'T',
    displayOrder: ['ABCDE', 'CDEAB', 'EABCD', 'BCDEA', 'DEABC'],
    ordinary: teamCases.framing,
    extreme: teamCases.verification,
    tie: teamCases.exactTie,
    short: teamCases.coordination,
    modified: teamCases.handoff,
    shareAndSaveOutcome: 'three-near-directions',
    otherOutcomes: {
      'alternatives': teamCases.alternatives,
      'one-near-direction': teamCases.nearOne,
      'three-near-directions': teamCases.nearThree,
      'clear-gap-two': teamCases.clearGapTwo,
      'handoff-by-one': teamCases.handoffByOne,
      'five-way-tie-first-options': teamCases.firstOptionsTie,
    },
  },
};
const reportStructures = {
  'spirit-animal': ['evidence', 'example', 'action', 'strength', 'limitation'],
  'communication-style': ['evidence', 'example', 'action', 'strength', 'limitation'],
  'happiness-source': ['evidence', 'example', 'action', 'strength', 'limitation'],
  'ei-person': ['evidence', 'example', 'action', 'strength', 'limitation'],
  'meeting-role': ['evidence', 'example', 'action', 'strength', 'limitation'],
};
const reportLimits = {
  'spirit-animal': /没有概率、人格能力或排名含义/,
  'communication-style': /不用于评价沟通能力、关系质量或工作表现/,
  'happiness-source': /不衡量幸福程度，也不用于健康诊断/,
  'ei-person': /不用于判断人格类型、社交能力、适应水平或心理健康/,
  'meeting-role': /不用于判断领导力、实际工作表现、招聘资格或职业适任/,
};
const shareThemes = {
  'spirit-animal': 'animal',
  'communication-style': 'communication',
  'happiness-source': 'reflection',
  'ei-person': 'social-recovery',
  'meeting-role': 'team-contribution',
};
const animalNames = {
  wolf: '狼', eagle: '鹰', bear: '熊', fox: '狐狸', owl: '猫头鹰', dolphin: '海豚',
  deer: '鹿', leopard: '豹', butterfly: '蝴蝶', turtle: '龟', lion: '狮子', snake: '蛇',
};
// Independent fixed inputs and winning totals from 5da52e9:docs/CONTENT.md §8.2.
const roleFixtures = {
  bear: { answers: 'DDDDDDDDDD', topScore: 9 },
  butterfly: { answers: 'AAAAAADDBC', topScore: 9 },
  deer: { answers: 'AAAADDCBCD', topScore: 9 },
  dolphin: { answers: 'AAAAAAACCB', topScore: 11 },
  eagle: { answers: 'AAAAABABDC', topScore: 10 },
  fox: { answers: 'AAAADBBBBB', topScore: 10 },
  leopard: { answers: 'AAAAAACDBC', topScore: 9 },
  lion: { answers: 'BAAAAAAAAA', topScore: 12 },
  owl: { answers: 'AAAAAAAAAA', topScore: 10 },
  snake: { answers: 'AAAAAAACDA', topScore: 9 },
  turtle: { answers: 'AAACAACADA', topScore: 10 },
  wolf: { answers: 'AAAAAAABAA', topScore: 11 },
};
const roleArtworkPaths = Object.fromEntries(Object.keys(roleFixtures).map(key => [
  key, `/assets/${['lion', 'fox', 'owl'].includes(key) ? 'p02-r02' : 'p02-r03'}/${key}.webp`,
]));
const themeArtworkPaths = {
  'spirit-animal': '/assets/p02-r02/woodland.webp',
  'communication-style': '/assets/p02-r02/conversation.webp',
  'happiness-source': '/assets/p02-r02/everyday.webp',
  'ei-person': '/assets/p03-r01/social-recovery.webp',
  'meeting-role': '/assets/p03-r01/team-contribution.webp',
};
const phase = process.env.MQ_CANDIDATE_PHASE ?? '5';
const releaseSize = { '2': 1, '3': 3, '4': 4, '5': 5 }[phase];
assert.ok(releaseSize, 'MQ_CANDIDATE_PHASE must be 2, 3, 4 or 5');
const testIds = ['spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role']
  .slice(0, releaseSize);
const candidateArtworkFiles = [...Object.values(roleArtworkPaths), ...testIds.map(id => themeArtworkPaths[id])];
const candidateFavicon = '/assets/p02-r03/brand-favicon.svg';
const viewports = [
  { name: 'desktop', width: 1440, height: 900, touch: false },
  { name: 'phone', width: 390, height: 844, touch: true },
  { name: 'tablet', width: 768, height: 1024, touch: true },
  { name: 'narrow', width: 320, height: 780, touch: true },
  { name: 'short', width: 320, height: 600, touch: true },
];

const evidenceDir = process.env.MQ_CANDIDATE_EVIDENCE_DIR
  ? resolve(process.env.MQ_CANDIDATE_EVIDENCE_DIR)
  : null;
if (evidenceDir) await mkdir(evidenceDir, { recursive: true });
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json')
  : import.meta.url);
const { chromium } = requireBrowser('playwright');

function record(check, actual) {
  console.log(JSON.stringify({ check, result: 'pass', ...actual }));
}

async function capture(page, name) {
  if (!evidenceDir) return;
  await page.screenshot({
    path: join(evidenceDir, name + '.png'),
    fullPage: !(await page.locator('#test-modal').isVisible()),
    animations: 'disabled',
  });
}

async function assertLayout(page, label) {
  const dimensions = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
    bodyWidth: document.body.scrollWidth,
  }));
  assert.ok(dimensions.scrollWidth <= dimensions.width + 1, label + ' document width: ' + JSON.stringify(dimensions));
  assert.ok(dimensions.bodyWidth <= dimensions.width + 1, label + ' body width: ' + JSON.stringify(dimensions));
}

async function verifyBoundary(site) {
  const document = await fetch(site.url, { redirect: 'error' });
  assert.equal(document.status, 200);
  assert.match(document.headers.get('x-robots-tag'), /noindex/i);
  assert.match(document.headers.get('content-security-policy'), /connect-src 'self'/);
  const markup = await document.text();
  assert.ok(markup.includes(`href="${candidateFavicon}"`), 'candidate serves its favicon in initial page markup');
  const favicon = await fetch(site.origin + candidateFavicon);
  assert.equal(favicon.status, 200);
  assert.equal(favicon.headers.get('content-type'), 'image/svg+xml');
  assert.match(await favicon.text(), /<svg[\s>]/);
  assert.match(markup, /<meta name="mindquiz-product-candidate" content="isolated-guest-v1">/);
  assert.doesNotMatch(markup, /cdn\.tailwindcss|cdnjs|localhost:3001/);
  const health = await fetch(site.origin + '/api/health');
  assert.deepEqual(await health.json(), { ok: true, mode: 'isolated-guest-fixture' });
  const guest = await fetch(site.origin + '/api/user/me');
  assert.deepEqual(await guest.json(), { code: 0, data: null });
  const artworkBytes = {};
  const distinctArtwork = new Set();
  for (const path of candidateArtworkFiles) {
    const image = await fetch(site.origin + path);
    assert.equal(image.status, 200, path);
    assert.equal(image.headers.get('content-type'), 'image/webp');
    const bytes = Buffer.from(await image.arrayBuffer());
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    artworkBytes[path] = bytes.length;
    distinctArtwork.add(createHash('sha256').update(bytes).digest('hex'));
  }
  assert.equal(distinctArtwork.size, candidateArtworkFiles.length, 'every allowlisted illustration has distinct bytes');
  for (const path of ['/assets/p02-r02/unlisted.webp', '/assets/p02-r03/unlisted.webp', '/assets/p03-r01/unlisted.webp']) {
    assert.equal((await fetch(site.origin + path)).status, 404);
  }

  for (const path of ['/admin.html', '/recharge.html', '/assets/pay.jpg', '/assets/wechat_pay.jpg',
    '/.git/config', '/server/config.js', '/js/admin.js', '/js/recharge.js', '/api/orders/tiers']) {
    assert.equal((await fetch(site.origin + path)).status, 404, path);
  }
  for (const path of ['/api/points/consume', '/api/auth/login', '/api/user/migrate', '/api/orders/create']) {
    assert.equal((await fetch(site.origin + path, { method: 'POST' })).status, 405, path);
  }
  const rejected = await new Promise((done, fails) => {
    get(site.url, { headers: { Host: 'different.example' } }, response => {
      response.resume();
      done(response.statusCode);
    }).once('error', fails);
  });
  assert.equal(rejected, 403);
  record('runner isolation', { sameOriginGuestFixture: true, liveBackendTested: false, artworkBytes });
}

function option(page, fixture, index, letter) {
  return page.locator(`button[data-option-id="${fixture.prefix}-${String(index + 1).padStart(2, '0')}-${letter}"]`);
}

async function verifyPng(download, filename, previewData) {
  assert.equal(await download.failure(), null, 'PNG download succeeds');
  assert.match(download.suggestedFilename(), /\.png$/i);
  const bytes = await readFile(await download.path());
  assert.ok(bytes.length > 1000);
  assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], 'PNG signature');
  assert.equal(bytes.toString('ascii', 12, 16), 'IHDR');
  assert.equal(bytes.toString('ascii', bytes.length - 8, bytes.length - 4), 'IEND');
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  assert.ok(width >= 320 && height >= 320, `PNG dimensions ${width}x${height}`);
  const digest = data => createHash('sha256').update(data).digest('hex');
  assert.equal(digest(bytes), digest(Buffer.from(previewData.split(',')[1], 'base64')), 'download matches preview pixels');
  if (evidenceDir && filename) await writeFile(join(evidenceDir, filename + '.png'), bytes);
  return { width, height, bytes: bytes.length };
}

/** Candidate release networking and browser data checks also used by its startup/navigation tests. */
export function observeArtifactTraffic(context, site, { expectedMissing = [] } = {}) {
  const allowed = new Set([
    ...site.manifest.files.map(file => '/' + file.path),
    ...Object.keys(site.manifest.routes),
    ...site.manifest.testIds.flatMap(id => [`/candidate/tests/${id}`, `/candidate/tests/${id}/`]),
    '/candidate',
    ...expectedMissing,
  ]);
  const requests = [];
  context.on('request', request => {
    const url = new URL(request.url());
    if (url.protocol !== 'blob:' && url.protocol !== 'data:') {
      requests.push({ origin: url.origin, pathname: url.pathname, method: request.method() });
    }
  });
  return async () => {
    assert.deepEqual(requests.filter(({ origin, pathname, method }) =>
      origin !== site.origin || method !== 'GET' || !allowed.has(pathname)), [],
    'standalone browser should only request same-origin candidate files');
    assert.deepEqual(await context.cookies(), [], 'no cookie is set by the standalone candidate');
    assert.equal(context.serviceWorkers().length, 0, 'no service worker participates in candidate delivery');
    return { staticRequests: requests.length, distinctPaths: [...new Set(requests.map(item => item.pathname))].sort() };
  };
}

async function observePage(browser, site, viewport, run, {
  intentionalOffline = false, staticArtifact = false, relayOrigin, denyClipboard = false,
} = {}) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    hasTouch: viewport.touch,
    isMobile: viewport.touch,
    acceptDownloads: true,
    reducedMotion: 'reduce',
  });
  try {
    const checkArtifactTraffic = staticArtifact ? observeArtifactTraffic(context, site) : null;
    const faults = [];
    const consoleErrors = [];
    const offlineArtwork = new Set();
    const apiWrites = [];
    context.on('request', request => {
      const url = new URL(request.url());
      if (url.origin === site.origin && url.pathname.startsWith('/api/') && request.method() !== 'GET') {
        apiWrites.push(request.method() + ' ' + url.pathname);
      }
    });
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== site.origin) {
        faults.push('external request: ' + url.hostname);
        return route.abort();
      }
      if (!relayOrigin) return route.continue();
      // Serve a reserved synthetic HTTPS browser origin entirely from the verified loopback artifact.
      const upstreamUrl = new URL(relayOrigin);
      upstreamUrl.pathname = url.pathname;
      upstreamUrl.search = url.search;
      const upstream = await fetch(upstreamUrl, { redirect: 'manual' });
      const headers = Object.fromEntries(upstream.headers);
      if (denyClipboard && route.request().resourceType() === 'document') {
        headers['permissions-policy'] = 'clipboard-write=()';
      }
      return route.fulfill({ status: upstream.status, headers, body: Buffer.from(await upstream.arrayBuffer()) });
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    page.on('pageerror', error => faults.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) faults.push(`HTTP ${response.status()} ${new URL(response.url()).pathname}`);
    });
    page.on('requestfailed', request => {
      const url = new URL(request.url());
      const reason = request.failure()?.errorText;
      if (intentionalOffline && url.origin === site.origin && candidateArtworkFiles.includes(url.pathname) &&
          reason === 'net::ERR_INTERNET_DISCONNECTED') {
        offlineArtwork.add(url.href);
      } else {
        faults.push(`${reason} ${url.pathname}`);
      }
    });
    page.on('console', message => {
      if (message.type() === 'error') consoleErrors.push({ text: message.text(), url: message.location().url });
    });
    const actual = await run(page, context);
    const unexpectedLog = consoleErrors.filter(({ text, url }) => {
      if (denyClipboard && /permissions policy.*clipboard|clipboard.*permissions policy/i.test(text)) return false;
      return !text.includes('net::ERR_INTERNET_DISCONNECTED') || !offlineArtwork.has(url);
    });
    assert.deepEqual(apiWrites, [], 'candidate issued a commercial/auth write');
    assert.deepEqual([...faults, ...unexpectedLog], [], 'unexpected browser, resource, or console errors');
    const traffic = checkArtifactTraffic ? await checkArtifactTraffic() : null;
    if (staticArtifact) {
      assert.deepEqual(await page.evaluate(() => Object.keys(sessionStorage)), []);
      const leftovers = await page.evaluate(() => Object.keys(localStorage));
      assert.ok(leftovers.every(key => key === 'quiz_site_history:guest'), 'no residual candidate state after the scenario');
    }
    if (offlineArtwork.size) {
      await page.waitForFunction(() => !document.querySelector('#modal-content .mq-result-art img'));
      assert.ok(await page.locator('#modal-content [data-art-unavailable]').count() > 0, 'failed art is replaced safely');
      return { ...actual, ...traffic, offlineArtwork: [...offlineArtwork].map(url => new URL(url).pathname) };
    }
    return staticArtifact ? { ...actual, ...traffic } : actual;
  } finally {
    await context.close();
  }
}

const modal = page => page.locator('#modal-content');
const action = (page, name) => modal(page).locator(`[data-action="${name}"]`);
const visiblePage = async (page, id) => {
  await page.locator('body.mq-product').waitFor();
  await page.locator(`.test-card[data-test-id="${id}"]`).waitFor();
};
const currentQuestion = (page, index) => page.waitForFunction(position =>
  document.querySelector('[data-quiz-current]')?.textContent.trim() === position, String(index + 1));
const assertFocused = (locator) => locator.evaluate(node => {
  if (node !== document.activeElement) throw new Error('Focus was not moved to the current step heading');
});

async function openIntro(page, site, id, viaCatalog = false, touch = false) {
  if (viaCatalog) {
    await visiblePage(page, id);
    const card = page.locator(`.test-card[data-test-id="${id}"]`);
    if (touch) await card.tap();
    else await card.click();
  } else {
    await page.goto(site.url + 'tests/' + id);
  }
  await action(page, 'start-test').waitFor();
  assert.equal(new URL(page.url()).pathname, '/candidate/tests/' + id);
  assert.match(await modal(page).innerText(), /免登录 · 免费完整报告/);
  await assertLayout(page, 'intro');
}

async function verifyCandidateStylesBeforeIntro(page, site, id) {
  let releaseStyles;
  const held = new Promise(resolve => { releaseStyles = resolve; });
  await page.route('**/css/product-candidate.css', async route => {
    await held;
    await route.continue();
  });
  try {
    await Promise.all([
      page.waitForRequest('**/css/product-candidate.css'),
      page.goto(site.url + 'tests/' + id, { waitUntil: 'commit' }),
    ]);
    await page.waitForFunction(() => document.readyState !== 'loading', null, { polling: 25 });
    assert.equal(await page.locator('body.mq-product').count(), 0, 'candidate controls wait for layout CSS');
    assert.equal(await action(page, 'start-test').count(), 0, 'intro is not rendered without layout CSS');
  } finally {
    releaseStyles();
  }
  await action(page, 'start-test').waitFor();
  await assertLayout(page, 'intro after withheld stylesheet');
  return { id, deferredUntilStyles: true, viewport: [390, 844] };
}

async function tabTo(page, locator) {
  for (let step = 0; step < 12; step++) {
    if (await locator.evaluate(node => node === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error('Could not reach the control using Tab');
}

async function choose(page, fixture, index, letter, method = 'click') {
  await currentQuestion(page, index);
  const button = option(page, fixture, index, letter);
  if (method === 'keyboard') {
    await tabTo(page, button);
    assert.ok(await button.evaluate(node => node === document.activeElement && node.matches(':focus-visible')));
    await page.keyboard.press('Space');
  } else if (method === 'touch') {
    await button.tap();
  } else if (method === 'double') {
    await button.dblclick();
  } else {
    await button.click();
  }
  assert.equal(await button.getAttribute('aria-pressed'), 'true', 'correct stable option is selected');
  await currentQuestion(page, index);
}

async function answerQuestions(page, fixture, answers, method) {
  for (const [index, letter] of [...answers].entries()) {
    if (fixture.displayOrder) {
      await currentQuestion(page, index);
      const displayed = await modal(page).locator('button[data-option-id]').evaluateAll(options =>
        options.map(button => button.dataset.optionId.at(-1)).join(''));
      assert.equal(displayed, fixture.displayOrder[index], 'display order rotates by question without changing stable answer IDs');
    }
    await choose(page, fixture, index, letter, method);
    const proceed = action(page, 'next-question');
    if (method === 'double') await proceed.dblclick();
    else if (method === 'touch') await proceed.tap();
    else if (method === 'keyboard') {
      await tabTo(page, proceed);
      await page.keyboard.press('Enter');
    } else await proceed.click();
  }
}

async function assertResult(page, site, id, expected, { assertArtwork = true } = {}) {
  const keys = modal(page).locator('[data-result-key]');
  await keys.first().waitFor();
  assert.deepEqual(
    (await keys.evaluateAll(cards => cards.map(card => card.dataset.resultKey))).sort(),
    expected.keys, 'report contains exactly the independently expected winners',
  );
  const structure = await keys.first().locator('[data-report-block]').evaluateAll(
    blocks => blocks.map(block => block.dataset.reportBlock));
  assert.deepEqual(structure, reportStructures[id], 'the report emphasizes the requested type-specific sections');
  const observed = await page.evaluate(async ({ origin, testId, letters }) => {
    const { getCandidateTest } = await import(origin + '/js/productContent.js');
    const { TestEngine } = await import(origin + '/js/tests.js');
    const engine = new TestEngine();
    const test = getCandidateTest(testId);
    engine.startTest(test);
    const selectedOptions = [...letters].map((letter, index) => {
      const question = test.questions[index];
      const answer = question.options.findIndex(option => option.id.endsWith('-' + letter));
      if (!engine.selectAnswer(index, answer)) throw new Error('Fixture did not find the stable option');
      const { text, scores } = question.options[answer];
      return { question: question.question, text, scores };
    });
    return { scores: engine.scores, topScore: Math.max(...Object.values(engine.scores)), selectedOptions };
  }, { origin: site.origin, testId: id, letters: expected.answers });
  assert.equal(observed.topScore, expected.topScore, 'engine score equals independent numerical fixture');
  if (expected.scores) assert.deepEqual(observed.scores, expected.scores, 'every axis equals its independent score');
  const near = modal(page).locator('[data-near-key]');
  assert.deepEqual((await near.evaluateAll(nodes => nodes.map(node => node.dataset.nearKey))).sort(), expected.nearKeys ?? [],
    'near directions appear separately from exact winners');
  if (expected.nearKeys?.length) {
    await modal(page).getByRole('heading', { name: '还有接近的方向', exact: true }).waitFor();
    assert.equal(await modal(page).locator('.mq-winner-list').count(), 0, 'near is distinct from a tied lead');
  }
  for (const entry of [...await keys.all(), ...await near.all()]) {
    const direction = (await entry.getAttribute('data-result-key')) ?? (await entry.getAttribute('data-near-key'));
    const evidence = await entry.locator('.mq-evidence-list li').evaluateAll(items => items.map(item => ({
      text: item.querySelector('strong')?.textContent,
      question: item.querySelector('span')?.textContent,
    })));
    assert.ok(evidence.length > 0, 'result explains its actual evidence');
    assert.ok(evidence.every(piece => observed.selectedOptions.some(choice =>
      choice.text === piece.text && choice.question === piece.question && (!expected.scores || choice.scores[direction] > 0))),
    'evidence names the actual selected answer and question contributing to the displayed direction');
    if (Object.hasOwn(reportStructures, id)) {
      const counted = ['meeting-role', 'ei-person'].includes(id);
      const rationale = await entry.locator('.mq-result-rationale').innerText();
      for (const item of evidence) assert.ok(rationale.includes(item.text), 'the reason cites this answer sheet');
      const details = entry.locator('.mq-breakdown');
      assert.equal(await details.evaluate(el => el.open), false);
      const lines = await details.locator('li').evaluateAll(rows => rows.map(row => [
        row.querySelector('small').textContent, row.querySelector('span').textContent, row.querySelector('b').textContent,
      ]));
      const expectedLines = observed.selectedOptions.map(({ text, scores }, index) => ({
        text, number: index + 1, weight: scores[direction], top: Math.max(...Object.values(scores)),
      })).filter(item => item.weight > 0).sort((a, b) => b.weight - a.weight);
      assert.deepEqual(lines, expectedLines.map(item => [
        `第 ${item.number} 题`, item.text, counted ? '+1 分' : `${item.weight === item.top ? '主分' : '辅分'} +${item.weight}`,
      ]));
      assert.equal(expectedLines.reduce((sum, item) => sum + item.weight, 0),
        expected.topScore - (expected.nearKeys?.includes(direction) ? 1 : 0));
      if (await entry.getAttribute('data-result-key')) {
        assert.ok(await entry.evaluate(node => {
          const order = [...node.querySelectorAll('[data-report-block], .mq-breakdown')];
          return order.at(-1).matches('.mq-breakdown') && node.querySelector('.mq-action-note').getClientRects().length > 0;
        }), 'the concrete action is visible before the optional, complete count');
      }
    }
  }
  const report = await modal(page).innerText();
  const method = modal(page).locator('.mq-report-grid aside');
  await method.getByRole('heading', { name: '使用范围', exact: true }).waitFor();
  assert.match(await method.innerText(), reportLimits[id],
    'the report discloses a concrete limit for this test type');
  if (id === 'communication-style' && expected.answers === 'AAAAAB') {
    const direct = keys.and(modal(page).locator('[data-result-key="direct"]'));
    const amiable = keys.and(modal(page).locator('[data-result-key="amiable"]'));
    const quotedChoice = '先回建议的方案和预计时间';
    const auxiliaryNote = '按规则给这一方式加辅分。';
    const evidenceFor = entry => entry.locator('.mq-evidence-list li').filter({ hasText: quotedChoice });
    assert.equal(await amiable.getByRole('heading', { name: '计入这一开场方式的选择', exact: true }).count(), 1);
    assert.equal(await evidenceFor(amiable).getByText(auxiliaryNote, { exact: true }).count(), 1,
      'the direct choice is identified as auxiliary when shown for the listening result');
    assert.equal(await evidenceFor(direct).count(), 1);
    assert.equal(await evidenceFor(direct).getByText(auxiliaryNote, { exact: true }).count(), 0,
      'the same selected choice remains primary evidence for the direct result');
    assert.match(await method.innerText(), /并列表示总分相同/);
  }
  assert.doesNotMatch(report, /匹配度|稀有度|超过全国|参与人数|准确率/);
  if (expected.keys.length > 1) assert.match(report, /相同|并列/);
  if (id === 'spirit-animal' && assertArtwork) await verifyReportArtwork(page, expected.keys);
  await assertLayout(page, 'report');
}

async function verifyReportArtwork(page, keys) {
  if (keys.length === 1) {
    assert.equal(await modal(page).locator('.mq-report-heading [data-quiz-heading]').innerText(), animalNames[keys[0]]);
  }
  for (const key of keys) {
    const scope = keys.length === 1 ? modal(page).locator('.mq-report-heading')
      : modal(page).locator(`[data-result-key="${key}"]`);
    const image = scope.locator('.mq-result-art img');
    await image.waitFor();
    const found = await image.evaluate(async element => {
      await element.decode();
      return { src: new URL(element.currentSrc).pathname, alt: element.alt, width: element.naturalWidth };
    });
    assert.equal(found.src, roleArtworkPaths[key]);
    assert.match(found.alt, new RegExp(animalNames[key]));
    assert.ok(found.width > 0);
  }
}

async function trackCanvasArtwork(page) {
  await page.evaluate(() => {
    const context = CanvasRenderingContext2D.prototype;
    const draw = context.drawImage;
    window.__candidateCanvasAssets = new WeakMap();
    context.drawImage = function (image, ...coordinates) {
      if (image instanceof HTMLImageElement) {
        const sources = window.__candidateCanvasAssets.get(this.canvas) ?? [];
        sources.push(new URL(image.currentSrc || image.src).pathname);
        window.__candidateCanvasAssets.set(this.canvas, sources);
      }
      return draw.call(this, image, ...coordinates);
    };
  });
}

async function verifyTieNavigation(page, keys) {
  const buttons = modal(page).locator('.mq-winner-list [data-action="candidate-report-jump"]');
  assert.equal(await buttons.count(), keys.length);
  for (const key of keys) {
    const heading = modal(page).locator(`[data-result-key="${key}"] [data-result-heading]`);
    const jump = buttons.and(modal(page).locator(`[data-winner-key="${key}"]`));
    const label = await jump.innerText();
    await jump.click();
    assert.ok(await heading.evaluate(element => element === document.activeElement));
    assert.equal(await heading.innerText(), label);
  }
  await modal(page).locator(`[data-result-key="${keys.at(-1)}"] [data-action="candidate-report-top"]`).click();
  await assertFocused(modal(page).locator('[data-quiz-heading]'));
}

async function cardPreview(page, id, variant) {
  const stage = modal(page).locator('.mq-share-preview');
  const canvas = stage.locator(`canvas[data-card-theme="${shareThemes[id]}"][data-card-variant="${variant}"]`);
  await canvas.waitFor();
  assert.doesNotMatch(await stage.innerText(), /此结果|原始答|\+\d+|已答|账号/);
  const kind = variant === 'invite' ? '邀请卡' : '角色卡';
  if (id === 'spirit-animal') assert.equal(await action(page, 'candidate-download').innerText(), '下载' + kind);
  const card = await canvas.evaluate(element => ({
    label: element.getAttribute('aria-label'),
    png: element.toDataURL(),
    assets: window.__candidateCanvasAssets?.get(element) ?? [],
    artFallback: element.hasAttribute('data-card-art-fallback'),
  }));
  return { id, kind, ...card };
}

async function downloadPreview(page, filename, preview) {
  const pending = page.waitForEvent('download');
  await action(page, 'candidate-download').click();
  const download = await pending;
  const expected = preview.id === 'spirit-animal' ? '心测-' + preview.kind + '-灵魂动物.png' : 'mindquiz-' + preview.id + '.png';
  assert.equal(download.suggestedFilename(), expected);
  return verifyPng(download, filename, preview.png);
}

async function verifyShare(page, site, id, filename, expected, {
  testFailure = false, verifyDefaultDownload = false,
} = {}) {
  await trackCanvasArtwork(page);
  await action(page, 'candidate-share').click();
  await action(page, 'candidate-download').waitFor();
  const invitation = await cardPreview(page, id, 'invite');
  assert.match(invitation.label, /MindQuiz 心测/);
  assert.deepEqual(invitation.assets, [themeArtworkPaths[id]]);
  assert.equal(invitation.artFallback, false);
  const scope = modal(page).locator('#mq-share-scope');
  const button = action(page, 'candidate-download');
  const prompt = await modal(page).locator('.mq-share-preview figcaption small').textContent();
  assert.match(prompt, /^.+？\nA  .+　B  .+\n.*互猜.*自创答案。$/u);
  assert.ok(invitation.label.endsWith(prompt), 'the accessible invitation matches the conversation on screen');
  assert.equal(await scope.count(), 0);
  assert.equal(await button.getAttribute('aria-describedby'), null);
  let variant = 'invite';
  if (id === 'spirit-animal') {
    const toggle = action(page, 'candidate-share-toggle');
    assert.equal(await toggle.isChecked(), false, 'share omits result details by default');
    assert.equal(await toggle.getAttribute('aria-describedby'), null);
    for (const name of Object.values(animalNames)) assert.ok(!invitation.label.includes(name));
    if (verifyDefaultDownload) await downloadPreview(page, filename + '-invite-card', invitation);
    await toggle.check();
    variant = expected.keys.length > 1 ? 'tie' : 'role';
    assert.equal(await toggle.getAttribute('aria-describedby'), 'mq-share-scope');
    assert.equal(await button.getAttribute('aria-describedby'), 'mq-share-scope');
    const detail = await scope.innerText();
    for (const key of expected.keys) assert.ok(detail.includes(animalNames[key]));
    if (variant === 'tie') assert.ok(detail.includes(`全部 ${expected.keys.length} 个并列角色`));
    assert.ok(await scope.evaluate(note => note.nextElementSibling.querySelector('[data-action="candidate-download"]') !== null));
    if (verifyDefaultDownload) {
      await toggle.uncheck();
      assert.equal(await scope.count(), 0);
      assert.equal(await button.getAttribute('aria-describedby'), null);
      assert.equal((await cardPreview(page, id, 'invite')).png, invitation.png);
      await toggle.check();
    }
  } else {
    assert.equal(await action(page, 'candidate-share-toggle').count(), 0, 'personal reflection result cannot be embedded');
  }
  let preview = await cardPreview(page, id, variant);
  if (variant !== 'invite') {
    for (const key of expected.keys) assert.ok(preview.label.includes(animalNames[key]), 'opted-in result appears');
    for (const key of Object.keys(animalNames).filter(key => !expected.keys.includes(key))) {
      const selectedNames = expected.keys.map(winner => animalNames[winner]).join('');
      if (!selectedNames.includes(animalNames[key])) assert.ok(!preview.label.includes(animalNames[key]));
    }
    assert.notEqual(invitation.png, preview.png, 'result opt-in changes the preview bitmap');
    assert.deepEqual([...preview.assets].sort(), expected.keys.map(key => roleArtworkPaths[key]).sort(),
      'PNG renderer painted exactly the expected role artwork files');
    assert.equal(preview.artFallback, false);
    if (variant === 'tie') {
      const caption = await modal(page).locator('.mq-share-preview figcaption').innerText();
      assert.match(caption, /并列故事角色/);
      for (const key of expected.keys) assert.ok(caption.includes(animalNames[key]));
    }
  }
  await assertLayout(page, 'share');
  await capture(page, filename + '-share');
  assert.equal(await action(page, 'candidate-copy-link').count(), 0, 'a preview does not offer a local URL');
  assert.match(await modal(page).locator('.mq-share-grid .mq-lead').innerText(), /本机预览.*下载卡片.*不会自动发送.*暂无公开邀请链接/);
  if (testFailure) {
    await page.evaluate(() => {
      const original = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function (callback) {
        HTMLCanvasElement.prototype.toBlob = original;
        callback(null);
      };
    });
    await action(page, 'candidate-download').click();
    await modal(page).getByText(/下载失败|无法生成|未能生成/).first().waitFor();
    assert.ok(await action(page, 'candidate-download').isEnabled(), 'download can recover');
    preview = await cardPreview(page, id, variant);
  }
  const png = await downloadPreview(page, filename + '-card', preview);
  if (id === 'ei-person' || id === 'meeting-role') {
    assert.equal(png.width, 960);
    assert.ok(png.height <= 904, 'new invitation title fits on one line without enlarging its PNG');
  }
  await action(page, 'candidate-share-back').click();
  await action(page, 'candidate-save').waitFor();
  assert.ok(await action(page, 'candidate-share').evaluate(button => button === document.activeElement));
  return { ...png, variant, artwork: preview.assets, invitationHash: createHash('sha256').update(invitation.png).digest('hex') };
}

const historyKey = 'mindquiz.p02-r01.history';

async function verifyInterruptedHistoryRead(page, site, previous) {
  const id = 'spirit-animal';
  const fixture = fixtures[id];
  await openIntro(page, site, id);
  await action(page, 'start-test').click();
  await answerQuestions(page, fixture, fixture.ordinary.answers, 'click');
  await assertResult(page, site, id, fixture.ordinary);
  // Fail only the next history read. A second read would succeed and could overwrite
  // the saved lion with the new owl if the first error were treated as empty history.
  await page.evaluate(key => {
    const original = Storage.prototype.getItem;
    Storage.prototype.getItem = function (name) {
      if (this !== localStorage || name !== key) return original.call(this, name);
      Storage.prototype.getItem = original;
      throw new DOMException('Simulated one-time history read failure', 'SecurityError');
    };
  }, historyKey);
  await action(page, 'candidate-save').click();
  const status = modal(page).locator('.mq-report-tools [role="status"]');
  await status.waitFor();
  assert.equal(await page.evaluate(key => localStorage.getItem(key), historyKey), previous,
    'an unreadable history must not authorize replacement');
  assert.match(await status.innerText(), /保存失败|无法保存|未能保存|存储不可用|无法读取/);
  assert.ok(await action(page, 'candidate-save').isEnabled(), 'the user can retry after a read failure');
  await action(page, 'close-modal').first().click();
  await modal(page).locator('[data-result-key]').waitFor({ state: 'hidden' });
}

async function verifyHistory(page, site, filename, id, expected) {
  const entries = page.locator('#history-container [data-action="candidate-history"]');
  const stored = () => page.evaluate(key => localStorage.getItem(key), historyKey);
  const legacyRecord = '[{"testId":"spirit-animal","resultKey":"owl","resultName":"既有记录"}]';
  await page.evaluate(record => localStorage.setItem('quiz_site_history:guest', record), legacyRecord);
  assert.equal(await entries.count(), 0, 'report and PNG download did not silently save history');
  assert.ok(!(await stored()) || JSON.parse(await stored()).length === 0, 'no implicit record in storage');
  assert.match(await modal(page).locator('.mq-report-tools .mq-save-hint').innerText(),
    /测试和最高分结果的名称与标识、保存时间，以及题目、计分和解释版本/);
  const testName = await page.locator(`.mq-test[data-test-id="${id}"] strong`).textContent();
  await action(page, 'candidate-save').click();
  const status = modal(page).locator('.mq-report-tools [role="status"]');
  await status.filter({ hasText: /已保存结果摘要/ }).waitFor();
  assert.match(await status.innerText(), /已保存结果摘要/);
  assert.ok(await status.evaluate(node => node === document.activeElement));
  assert.equal(await action(page, 'candidate-save').isDisabled(), true);
  await action(page, 'close-modal').first().click();
  await entries.first().waitFor();
  assert.equal(await entries.count(), 1);
  const storedResult = await stored();
  assert.match(storedResult, /"version"/);
  assert.doesNotMatch(storedResult, /"answers"|"optionIds"|(?:A|C|H|SR|T)-\d{2}-[A-E]/,
    'stored completion has no raw answer identifiers');
  const [summary] = JSON.parse(storedResult);
  assert.deepEqual(Object.keys(summary).sort(), ['completedAt', 'testId', 'testName', 'version', 'winners']);
  assert.equal(summary.testId, id);
  assert.equal(summary.testName, testName);
  assert.deepEqual(Object.keys(summary.version).sort(), ['content', 'report', 'scoring']);
  assert.ok(summary.winners.every(winner => Object.keys(winner).sort().join(',') === 'key,name'));
  if (id === 'communication-style') assert.equal(summary.version.report, 'communication-style-p02-r02-report-v5');
  if (id === 'happiness-source') assert.equal(summary.version.report, 'happiness-source-p02-r02-report-v5');
  assert.deepEqual(summary.winners.map(winner => winner.key).sort(), expected.keys, 'only the exact winner summaries are saved');
  if (id === 'ei-person' || id === 'meeting-role') {
    for (const version of ['content', 'scoring', 'report']) {
      const revision = version === 'report' ? (id === 'meeting-role' ? 3 : 2) : 1;
      assert.equal(summary.version[version], `${id}-p03-r01-${version}-v${revision}`);
    }
  }
  await page.goto(site.url + '#history-section');
  await entries.first().waitFor();
  assert.equal(await entries.count(), 1, 'explicit save survives refresh without duplicates');
  await assertLayout(page, 'history');
  await capture(page, filename + '-history');
  await entries.first().click();
  const history = modal(page).locator('.mq-history-reader');
  await history.waitFor();
  assert.match(await history.innerText(), /测试名称、最高分结果、保存时间和版本/);
  assert.equal(await history.locator('[data-action="candidate-share"]').count(), 0);
  await modal(page).getByRole('button', { name: '返回本机历史', exact: true }).click();
  await history.waitFor({ state: 'hidden' });
  assert.ok(await entries.first().evaluate(node => node === document.activeElement));
  if (id === 'spirit-animal' && expected === fixtures[id].modified) {
    await verifyInterruptedHistoryRead(page, site, storedResult);
  }
  await page.locator('#history-container [data-action="candidate-clear-history"]').click();
  const confirm = page.getByRole('button', { name: /确认清除/ });
  await confirm.waitFor();
  assert.equal(await stored(), storedResult, 'requesting removal still requires confirmation');
  await confirm.click();
  await page.locator('#history-container [role="status"]').filter({ hasText: /已清除本机历史/ }).waitFor();
  await entries.first().waitFor({ state: 'hidden' });
  assert.equal(await stored(), null, 'clear removed the summary before reloading');
  await page.reload();
  await visiblePage(page, id);
  assert.equal(await entries.count(), 0, 'cleared history does not return after refresh');
  assert.equal(await page.evaluate(() => localStorage.getItem('quiz_site_history:guest')), legacyRecord,
    'candidate history actions preserve existing guest data');
}

async function exercisePath(page, site, viewport, id, fixture, { staticArtifact = false } = {}) {
  const desktop = viewport.name === 'desktop';
  const filename = id + '-' + viewport.name;
  const expected = ({
    desktop: fixture.modified,
    phone: fixture.tie,
    tablet: fixture.extreme,
    narrow: fixture.ordinary,
    short: fixture.short ?? fixture.tie,
  })[viewport.name];
  await page.goto(site.url);
  await visiblePage(page, id);
  assert.deepEqual(await page.locator('.test-card[data-test-id]').evaluateAll(
    cards => cards.map(card => card.dataset.testId)), testIds);
  await assertLayout(page, 'home');
  if (id === testIds[0]) await capture(page, 'catalog-' + viewport.name);
  const touchEntry = staticArtifact && viewport.touch;
  await openIntro(page, site, id, true, touchEntry);
  await capture(page, filename + '-intro');
  if (touchEntry) await action(page, 'start-test').tap();
  else await action(page, 'start-test').click();
  await currentQuestion(page, 0);
  await assertFocused(modal(page).locator('[data-quiz-heading]'));
  await assertLayout(page, 'question');
  if (viewport.touch) {
    const targets = await modal(page).locator('button[data-option-id]').evaluateAll(buttons =>
      buttons.map(button => ({ width: button.offsetWidth, height: button.offsetHeight })));
    assert.ok(targets.length >= 4 && targets.every(target => target.width >= 44 && target.height >= 44),
      'every answer tap target is at least 44×44 CSS px');
  }
  await capture(page, filename + '-answer');

  if (desktop) {
    await action(page, 'next-question').click();
    await modal(page).getByRole('alert').filter({ hasText: /选/ }).waitFor();
    await currentQuestion(page, 0);
    assert.equal(await modal(page).locator('[data-result-key]').count(), 0);
    const unchecked = option(page, fixture, 0, 'A');
    await unchecked.evaluate(button => {
      const invalid = button.cloneNode(true);
      invalid.dataset.optionIndex = '999';
      invalid.dataset.optionId += '-invalid';
      button.after(invalid);
      invalid.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      invalid.remove();
    });
    assert.equal(await unchecked.getAttribute('aria-pressed'), 'false', 'invalid option ignored');
    await choose(page, fixture, 0, 'A', 'keyboard');
    assert.equal(await page.locator('#candidate-progress').evaluate(element => element.value), 1);
    await action(page, 'next-question').dblclick();
    await currentQuestion(page, 1);
    await action(page, 'go-back').click();
    await currentQuestion(page, 0);
    assert.equal(await option(page, fixture, 0, 'A').getAttribute('aria-pressed'), 'true', 'previous answer retained on back');
  }
  await answerQuestions(page, fixture, expected.answers, desktop ? 'double' : 'touch');
  await assertResult(page, site, id, expected);
  await capture(page, filename + '-report');
  if (expected.keys.length > 1) await verifyTieNavigation(page, expected.keys);
  const png = await verifyShare(page, site, id, filename, expected, { testFailure: desktop });
  if (staticArtifact) {
    assert.deepEqual(await page.evaluate(() => Object.keys(localStorage)), [],
      'taking a quiz and sharing it creates no implicit durable browser storage');
  }
  await verifyHistory(page, site, filename, id, expected);
  return { id, viewport: [viewport.width, viewport.height], winners: expected.keys, independentScore: expected.topScore, png };
}

async function verifyAdditionalOutcome(page, site, id, name, expected) {
  await openIntro(page, site, id);
  await action(page, 'start-test').tap();
  await answerQuestions(page, fixtures[id], expected.answers, 'touch');
  await assertResult(page, site, id, expected);
  if (expected.keys.length > 1) await verifyTieNavigation(page, expected.keys);
  const label = `${id}-${name}`;
  await capture(page, label + '-report');
  if (expected.nearKeys?.length) {
    await modal(page).locator('.mq-near-results').scrollIntoViewIfNeeded();
    await capture(page, label + '-near');
  }
  const recommendations = modal(page).locator('.mq-related [data-action="open-recommend"]');
  assert.deepEqual(await recommendations.evaluateAll(nodes => nodes.map(node => node.dataset.testId)),
    testIds.filter(testId => testId !== id), 'all other approved real candidates are recommended');
  if (name === fixtures[id].shareAndSaveOutcome) {
    const png = await verifyShare(page, site, id, label, expected);
    await verifyHistory(page, site, label, id, expected);
    return { id, name, scores: expected.scores, winners: expected.keys, near: expected.nearKeys, png };
  }
  await recommendations.first().tap();
  await action(page, 'start-test').waitFor();
  assert.equal(new URL(page.url()).pathname, '/candidate/tests/' + testIds.find(testId => testId !== id));
  assert.equal(await page.evaluate(() => localStorage.getItem('mindquiz.p02-r01.history')), null,
    'continue exploration leaves the current unselected history empty');
  return { id, name, scores: expected.scores, winners: expected.keys, near: expected.nearKeys, relatedOpened: true };
}

async function verifyInterruptedSessions(page, context, site, id, fixture) {
  const start = action(page, 'start-test');
  const draft = action(page, 'candidate-draft');
  const resume = action(page, 'resume-test');
  await openIntro(page, site, id);
  await start.click();
  await choose(page, fixture, 0, 'A');
  await action(page, 'next-question').click();
  await currentQuestion(page, 1);
  await page.reload();
  await start.waitFor();
  assert.equal(await resume.count(), 0, 'refresh never enables draft storage silently');
  await start.click();
  await draft.waitFor();
  const draftEntry = () => page.evaluate(key => localStorage.getItem(key), 'mindquiz.p02-r01.draft.' + id);
  assert.equal(await draftEntry(), null);
  await draft.check();
  await choose(page, fixture, 0, 'A');
  await action(page, 'next-question').click();
  await currentQuestion(page, 1);
  await page.locator('.mq-draft:not([aria-busy="true"])').waitFor();
  const retained = JSON.parse(await draftEntry());
  assert.ok(retained.expiresAt - Date.now() > 23 * 60 * 60 * 1000 && retained.expiresAt - Date.now() <= 24 * 60 * 60 * 1000,
    'enabled draft is capped at 24 hours');
  await page.reload();
  await resume.click();
  await currentQuestion(page, 1);
  assert.equal(await modal(page).locator('[data-quiz-answered]').textContent(), '1');
  await action(page, 'go-back').click();
  await currentQuestion(page, 0);
  assert.equal(await option(page, fixture, 0, 'A').getAttribute('aria-pressed'), 'true');
  await draft.uncheck();
  await page.locator('[data-candidate-draft-status]').filter({ hasText: '已清除本机草稿' }).waitFor();
  await page.reload();
  await start.waitFor();
  assert.equal(await resume.count(), 0, 'turning off draft removes the stored draft');
  await start.click();
  await draft.check();
  await page.locator('[data-candidate-draft-status]').filter({ hasText: '本机已保存进度' }).waitFor();
  await page.evaluate(key => {
    const draft = JSON.parse(localStorage.getItem(key));
    draft.expiresAt = Date.now() - 1000;
    localStorage.setItem(key, JSON.stringify(draft));
  }, 'mindquiz.p02-r01.draft.' + id);
  await page.reload();
  await modal(page).getByText('旧草稿已过期或与当前版本不符，请重新开始。').waitFor();
  assert.equal(await draftEntry(), null, 'expired draft was removed');
  await start.click();
  await action(page, 'close-modal').click();
  await page.getByRole('button', { name: '确定退出', exact: true }).click();
  await page.locator('#test-modal').waitFor({ state: 'hidden' });
  const entries = page.locator('#history-container [data-action="candidate-history"]');
  assert.equal(await entries.count(), 0, 'interrupted inputs do not complete history');

  await openIntro(page, site, id, true);
  await start.click();
  await page.waitForLoadState('networkidle');
  await context.setOffline(true);
  await answerQuestions(page, fixture, fixture.ordinary.answers, 'keyboard');
  assert.deepEqual(
    (await modal(page).locator('[data-result-key]').evaluateAll(cards => cards.map(card => card.dataset.resultKey))).sort(),
    fixture.ordinary.keys, 'fully loaded guest flow is usable without an API connection',
  );
  await context.setOffline(false);
  return { id, offlineKeyboardAnswers: fixture.ordinary.answers.length, draftOffByDefault: true, explicitDraftRestored: true, expiredDraftCleared: true };
}

async function checkUnavailableStorage(page, site, id, fixture) {
  await page.addInitScript(() => {
    for (const name of ['getItem', 'setItem', 'removeItem']) {
      Storage.prototype[name] = () => { throw new DOMException('Simulated storage refusal', 'SecurityError'); };
    }
  });
  await openIntro(page, site, id);
  await action(page, 'start-test').click();
  await answerQuestions(page, fixture, fixture.ordinary.answers, 'click');
  await assertResult(page, site, id, fixture.ordinary);
  await action(page, 'candidate-save').click();
  await modal(page).getByText(/保存失败|无法保存|未能保存|存储不可用/).first().waitFor();
  assert.equal(await action(page, 'candidate-save').isEnabled(), true);
  assert.equal(await modal(page).locator('[data-result-key]').count(), fixture.ordinary.keys.length);
  return { id, answerWorks: true, saveFailureShown: true };
}

async function verifyIllustratedRole(page, site, key) {
  const id = 'spirit-animal';
  const expected = { ...roleFixtures[key], keys: [key] };
  await openIntro(page, site, id);
  await action(page, 'start-test').click();
  await answerQuestions(page, fixtures[id], expected.answers, 'click');
  await assertResult(page, site, id, expected);
  const label = id + '-role-' + key;
  await capture(page, label + '-report');
  const png = await verifyShare(page, site, id, label, expected, { verifyDefaultDownload: key === 'fox' });
  return { id, winner: key, independentScore: expected.topScore, downloadedInvite: key === 'fox', png };
}

async function verifyCardLayouts(page, site) {
  await page.goto(site.url);
  return page.evaluate(async ({ names, scopedIds }) => {
    const { candidateCardFields, renderCandidateCardPreview } = await import('/js/productShare.js');
    const { getCandidateTest } = await import('/js/productContent.js');
    const spirit = getCandidateTest('spirit-animal');
    const forbiddenReport = new Proxy({}, { get() { throw new Error('private report accessed'); } });
    for (const id of scopedIds) {
      const fields = candidateCardFields(getCandidateTest(id), forbiddenReport, id !== 'spirit-animal');
      if (fields.variant !== 'invite' || fields.items.length !== 0 || !fields.imageUrl) {
        throw new Error('Invite contains private report model fields');
      }
    }
    const winners = Object.keys(names).map(key => ({ key, name: 'private-stand-in', evidence: ['private-evidence'] }));
    const all = candidateCardFields(spirit, { winners }, true);
    if (all.items.length !== 12 || JSON.stringify(all).includes('private-') ||
        all.items.filter(item => item.imageUrl).length !== 12 || all.items.filter(item => item.symbol).length !== 12) {
      throw new Error('Role art allowlist or canonical label count changed');
    }
    const paint = [];
    const original = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, x, y) {
      const size = Number(this.font.match(/([\d.]+)px/)?.[1]);
      const width = this.measureText(text).width;
      const left = this.textAlign === 'center' ? x - width / 2 : x;
      paint.push({ text, left, right: left + width, top: y, bottom: y + size * 1.25,
        canvasWidth: this.canvas.width, canvasHeight: this.canvas.height });
      return original.call(this, text, x, y);
    };
    try {
      const manyRoles = await renderCandidateCardPreview(all);
      const longTitle = '回看最近那些给你留下印象的生活片段，想一想接下来愿意给哪一种体验留出更多时间。'.repeat(3);
      const longInvite = await renderCandidateCardPreview(candidateCardFields({
        ...getCandidateTest('happiness-source'), name: longTitle,
      }, forbiddenReport));
      for (const name of Object.values(names)) {
        if (!paint.some(item => item.text === name)) throw new Error('Missing role label in bitmap text operations');
      }
      if (paint.some(line => line.left < 0 || line.right > line.canvasWidth ||
          line.top < 0 || !Number.isFinite(line.bottom) || line.bottom > line.canvasHeight)) {
        throw new Error('Text operations exceed the export bitmap');
      }
      if (!paint.some(line => line.text.length > 12)) throw new Error('Long-title wrapping did not exercise text measurement');
      return { availableFallbacks: 12, illustratedRoles: 12, tieBitmapHeight: manyRoles.height,
        longTitleBitmapHeight: longInvite.height, checkedTextOperations: paint.length };
    } finally {
      CanvasRenderingContext2D.prototype.fillText = original;
    }
  }, { names: animalNames, scopedIds: testIds });
}

async function verifyGuardedExit(page, site) {
  await openIntro(page, site, testIds[0]);
  await action(page, 'start-test').press('Enter');
  await action(page, 'select-option').first().press('Enter');
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await action(page, 'close-modal').press('Enter');
  const exit = page.locator('[data-confirm="exit"]');
  const { width, height } = page.viewportSize();
  for (const button of [page.locator('[data-confirm="cancel"]'), exit]) {
    await button.scrollIntoViewIfNeeded();
    const rect = await button.boundingBox();
    assert.ok(rect.x >= 0 && rect.x + rect.width <= width && rect.y >= 0 && rect.y + rect.height <= height,
      'Both exit choices must be reachable at double text size');
  }
  await exit.tap();
  await page.locator('#test-modal').waitFor({ state: 'hidden' });
  return { viewport: [width, height], textScale: 2 };
}

async function verifyShortScreenBrand(page, site) {
  await page.goto(site.url);
  const chineseName = page.locator('nav .mq-brand-zh');
  await chineseName.waitFor();
  const box = await chineseName.boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= 320 && box.y >= 0 && box.y + box.height <= 600);
  assert.equal(await chineseName.innerText(), '心测');
  const { mark, liveIcon, iconMark, moduleMark } = await page.evaluate(async favicon => {
    const { candidateBrand } = await import('/js/productBrand.js');
    const svg = new DOMParser().parseFromString(await (await fetch(favicon)).text(), 'image/svg+xml');
    return {
      mark: document.querySelector('nav .mq-brand-sign path').getAttribute('d'),
      liveIcon: new URL(document.querySelector('link[rel="icon"]').href).pathname,
      iconMark: svg.querySelector('path').getAttribute('d'),
      moduleMark: candidateBrand.path,
    };
  }, candidateFavicon);
  assert.equal(liveIcon, candidateFavicon);
  assert.equal(mark, moduleMark);
  assert.equal(iconMark, moduleMark);
  return { viewport: [320, 600], chineseName: '心测', sharedGeometry: true };
}

async function verifyRoleArtworkFailure(browser, site) {
  const context = await browser.newContext({ viewport: { width: 320, height: 600 }, hasTouch: true, isMobile: true });
  try {
    const page = await context.newPage();
    const key = 'wolf';
    const id = 'spirit-animal';
    const expected = { ...roleFixtures[key], keys: [key] };
    const url = site.origin + roleArtworkPaths[key];
    let unavailable = true;
    let failedArtworkRequests = 0;
    const runtimeErrors = [];
    page.on('pageerror', error => runtimeErrors.push(error.message));
    await page.route(url, async route => {
      if (!unavailable) return route.continue();
      failedArtworkRequests++;
      return route.fulfill({ status: 503, contentType: 'text/plain', body: 'intentional QA role artwork fixture' });
    });
    await openIntro(page, site, id);
    await action(page, 'start-test').click();
    await answerQuestions(page, fixtures[id], expected.answers, 'touch');
    await assertResult(page, site, id, expected, { assertArtwork: false });
    await modal(page).locator('[data-art-unavailable]').first().waitFor({ state: 'attached' });
    assert.equal(await modal(page).locator('.mq-result-art img').count(), 0);
    assert.match(await modal(page).locator('.mq-report-heading').innerText(), /狼/);
    await capture(page, 'spirit-animal-wolf-failed-art-report');
    await trackCanvasArtwork(page);
    await action(page, 'candidate-share').click();
    const invite = await cardPreview(page, id, 'invite');
    assert.deepEqual(invite.assets, [themeArtworkPaths[id]]);
    assert.ok(!invite.label.includes('狼'));
    await action(page, 'candidate-share-toggle').check();
    const fallback = await cardPreview(page, id, 'role');
    assert.equal(fallback.artFallback, true);
    assert.match(fallback.label, /狼的插画暂不可用，使用同名符号/);
    assert.deepEqual(fallback.assets, []);
    await capture(page, 'spirit-animal-wolf-failed-art-share');
    // A recovered connection must not change what the user already chose to download.
    unavailable = false;
    const png = await downloadPreview(page, 'spirit-animal-wolf-failed-art-card', fallback);
    assert.ok(failedArtworkRequests >= 2, 'the report and opted-in preview both encountered the missing role');
    assert.deepEqual(runtimeErrors, [], 'failed role artwork avoids uncaught JS errors');
    return { id, key, failedArtworkRequests, reusedPreviewAfterRecovery: true, png };
  } finally {
    await context.close();
  }
}

async function verifyCoverFailure(browser, site, { staticArtifact = false } = {}) {
  const context = await browser.newContext();
  try {
    const checkArtifactTraffic = staticArtifact ? observeArtifactTraffic(context, site) : null;
    if (staticArtifact) {
      await context.route('**/*', route => new URL(route.request().url()).origin === site.origin
        ? route.continue() : route.abort());
    }
    const page = await context.newPage();
    const coverUrl = site.origin + '/assets/p02-r02/woodland.webp';
    const runtimeErrors = [];
    let failedDownloads = 0;
    let coverRequests = 0;
    page.on('pageerror', error => runtimeErrors.push(error.message));
    page.on('download', () => failedDownloads++);
    await page.route(coverUrl, route => {
      coverRequests++;
      return route.fulfill({ status: 503, contentType: 'text/plain', body: 'intentional QA fixture' });
    });
    const id = 'spirit-animal';
    const fixture = fixtures[id];
    await openIntro(page, site, id);
    await action(page, 'start-test').click();
    await answerQuestions(page, fixture, fixture.ordinary.answers, 'click');
    await action(page, 'candidate-share').click();
    await action(page, 'candidate-download').click();
    const feedback = modal(page).locator('[data-candidate-download-feedback]');
    await feedback.getByText(/未能生成图片|无法生成图片/).waitFor();
    assert.doesNotMatch(await feedback.innerText(), /复制测试链接/, 'preview failure offers only available recovery');
    assert.ok(coverRequests > 0, 'same-origin asset was actually requested and denied');
    assert.equal(await action(page, 'candidate-download').isEnabled(), true);
    assert.equal(failedDownloads, 0, 'failed cover does not claim successful PNG download');
    await action(page, 'candidate-share-back').click();
    await assertResult(page, site, id, fixture.ordinary);
    assert.deepEqual(runtimeErrors, [], 'asset failure avoids uncaught JS errors');
    const traffic = checkArtifactTraffic ? await checkArtifactTraffic() : null;
    return { id, simulatedStatus: 503, coverRequests, failedDownloads, reportRetained: true, ...traffic };
  } finally {
    await context.close();
  }
}

async function verifyShareReentry(page, context, site, expectedLink = null) {
  if (expectedLink) await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: site.origin });
  await page.addInitScript(copyEnabled => {
    // Run the real browser operations, then hold delivery to the application.
    const encode = HTMLCanvasElement.prototype.toBlob;
    const copies = [];
    const encodes = [];
    window.candidateShareQueue = { copies, encodes };
    HTMLCanvasElement.prototype.toBlob = function (callback, ...args) {
      encode.call(this, blob => encodes.push(() => callback(blob)), ...args);
    };
    if (copyEnabled) {
      const copy = navigator.clipboard.writeText.bind(navigator.clipboard);
      navigator.clipboard.writeText = text => new Promise((resolve, reject) => {
        copy(text).then(() => copies.push({ resolve, reject }), error => copies.push({ resolve: () => reject(error), reject }));
      });
    }
  }, Boolean(expectedLink));
  const downloads = [];
  page.on('download', download => downloads.push(download));
  const id = 'spirit-animal';
  await openIntro(page, site, id);
  await action(page, 'start-test').click();
  await answerQuestions(page, fixtures[id], roleFixtures.owl.answers, 'click');
  await action(page, 'candidate-share').click();
  await action(page, 'candidate-share-toggle').check();
  await cardPreview(page, id, 'role');
  const copyButton = action(page, 'candidate-copy-link');
  if (expectedLink) {
    await copyButton.click();
    await page.waitForFunction(() => window.candidateShareQueue.copies.length === 1);
  } else {
    assert.equal(await copyButton.count(), 0, 'role opt-in does not enable portable links in preview');
  }
  await action(page, 'candidate-download').click();
  await page.waitForFunction(() => window.candidateShareQueue.encodes.length === 1);
  await action(page, 'candidate-share-back').click();
  await action(page, 'candidate-share').click();
  assert.equal(await action(page, 'candidate-share-toggle').isChecked(), false);
  const currentPreview = await cardPreview(page, id, 'invite');
  const downloadButton = action(page, 'candidate-download');
  await downloadButton.click();
  assert.equal(await downloadButton.isEnabled(), false, 'the new view starts its own download immediately');
  await page.waitForFunction(() => window.candidateShareQueue.encodes.length === 2);
  const back = action(page, 'candidate-share-back');
  await back.focus();
  await page.evaluate(() => {
    window.candidateShareQueue.copies[0]?.resolve();
    window.candidateShareQueue.encodes[0]();
  });
  assert.equal(await downloadButton.isEnabled(), false, 'old completions cannot end the new download');
  await assertFocused(back);
  assert.equal(await modal(page).getByText(/已复制测试介绍链接|手动复制测试链接/).count(), 0);
  if (expectedLink) {
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), expectedLink,
      'the opted-in role does not enter the invitation URL');
  } else {
    assert.equal(await copyButton.count(), 0, 're-entry cannot enable portable links in preview');
  }
  const pending = page.waitForEvent('download');
  await page.evaluate(() => window.candidateShareQueue.encodes[1]());
  const png = await verifyPng(await pending, null, currentPreview.png);
  await modal(page).getByText('图片已交给浏览器下载。').waitFor();
  assert.equal(downloads.length, 1, 'only the current invite is downloaded');
  if (!expectedLink) return { freshInvitePng: png, staleDownloadIgnored: true, copyUnavailable: true };

  await downloadButton.click();
  await page.waitForFunction(() => window.candidateShareQueue.encodes.length === 3);
  await copyButton.click();
  await page.waitForFunction(() => window.candidateShareQueue.copies.length === 2);
  await page.evaluate(() => window.candidateShareQueue.copies[1].resolve());
  await modal(page).getByText('已复制测试介绍链接。').waitFor();
  assert.equal(await downloadButton.isEnabled(), false, 'copy feedback leaves the current PNG pending');
  const pendingConcurrent = page.waitForEvent('download');
  await page.evaluate(() => window.candidateShareQueue.encodes[2]());
  await verifyPng(await pendingConcurrent, null, currentPreview.png);
  await modal(page).getByText('图片已交给浏览器下载。').waitFor();
  assert.equal(await modal(page).getByText('已复制测试介绍链接。').count(), 1);
  await assertFocused(copyButton);
  assert.equal(downloads.length, 2, 'concurrent copy and download still deliver only one more invite');
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), expectedLink,
    'default and opted-in previews use the same canonical introduction URL');
  await copyButton.click();
  await page.waitForFunction(() => window.candidateShareQueue.copies.length === 3);
  await copyButton.click();
  await page.waitForFunction(() => window.candidateShareQueue.copies.length === 4);
  await page.evaluate(async () => {
    const { copies } = window.candidateShareQueue;
    copies[3].resolve();
    await Promise.resolve();
    copies[2].reject(new DOMException('Delayed clipboard failure', 'NotAllowedError'));
  });
  assert.equal(await modal(page).getByText('已复制测试介绍链接。').count(), 1);
  assert.equal(await modal(page).getByRole('textbox', { name: /手动复制/ }).count(), 0,
    'an older copy cannot overwrite the latest copy in the same share view');
  const recipient = await context.newPage();
  try {
    const response = await recipient.goto(expectedLink);
    assert.equal(response.status(), 200);
    assert.match(response.headers()['content-security-policy'], /connect-src 'none'/);
    await action(recipient, 'start-test').waitFor();
    assert.equal(await action(recipient, 'resume-test').count(), 0);
    assert.equal(await recipient.locator('[data-option-id], [data-result-key]').count(), 0);
    const url = new URL(recipient.url());
    assert.equal(url.origin + url.pathname + '/', expectedLink, 'recipient opens its matching introduction');
    assert.equal(url.search + url.hash, '');
  } finally {
    await recipient.close();
  }
  return { freshInvitePng: png, staleCopyAndDownloadIgnored: true, concurrentFeedbackRetained: true,
    olderCopyInSameViewIgnored: true, canonicalInvitation: expectedLink, recipientOpenedIntro: true };
}

async function verifyCopySuppression(page, site) {
  const id = 'communication-style';
  const misleadingQuery = '?publicOrigin=https%3A%2F%2Fmindquiz.example&share=1#synthetic';
  await page.goto(site.url + 'tests/' + id + misleadingQuery);
  await action(page, 'start-test').click();
  await answerQuestions(page, fixtures[id], fixtures[id].ordinary.answers, 'click');
  await action(page, 'candidate-share').click();
  const preview = await cardPreview(page, id, 'invite');
  assert.equal(await action(page, 'candidate-copy-link').count(), 0, 'request origin and URL input cannot enable invitations');
  assert.equal(await modal(page).getByRole('textbox', { name: /手动复制/ }).count(), 0);
  const guidance = await modal(page).locator('.mq-share-grid .mq-lead').innerText();
  assert.match(guidance, /下载卡片.*不会自动发送.*暂无公开邀请链接/);
  assert.match(guidance, site.origin.startsWith('https:') ? /内部体验/ : /本机预览/);
  const png = await downloadPreview(page, null, preview);
  return { copyUnavailable: true, origin: site.origin, queryCannotEnableCopy: true, png };
}

async function verifyManualCopy(page, site, expectedLink) {
  const id = 'spirit-animal';
  await page.goto(site.url + 'tests/' + id + '?campaign=synthetic#sample');
  await action(page, 'start-test').tap();
  await answerQuestions(page, fixtures[id], fixtures[id].tie.answers, 'tap');
  await action(page, 'candidate-share').tap();
  await action(page, 'candidate-share-toggle').check();
  const preview = await cardPreview(page, id, 'tie');
  for (const key of fixtures[id].tie.keys) assert.ok(preview.label.includes(animalNames[key]));
  await action(page, 'candidate-copy-link').tap();
  const manual = modal(page).getByRole('textbox', { name: '手动复制测试链接', exact: true });
  await manual.waitFor();
  assert.equal(await manual.inputValue(), expectedLink);
  assert.equal(await manual.getAttribute('readonly'), '');
  await assertFocused(manual);
  assert.equal(await modal(page).getByText('已复制测试介绍链接。').count(), 0);
  assert.equal(await manual.evaluate(input => input.selectionEnd - input.selectionStart), expectedLink.length);
  const png = await downloadPreview(page, 'standalone-explicit-public-tie', preview);
  await capture(page, 'standalone-explicit-public-manual-link');
  await action(page, 'candidate-share-back').tap();
  await action(page, 'candidate-share').tap();
  assert.equal(await manual.count(), 0, 'manual feedback does not survive re-entry');
  assert.equal(await action(page, 'candidate-share-toggle').isChecked(), false);
  await cardPreview(page, id, 'invite');
  return { clipboardDeniedByBrowser: true, canonicalInvitation: expectedLink, optedInTie: fixtures[id].tie.keys, png };
}

export async function runStandaloneShareOriginChecks(browser, defaultSite, configuredSite, publicOrigin) {
  const staticArtifact = { staticArtifact: true };
  const previewAt = (site, origin) => ({ ...site, origin, url: origin + '/candidate/' });
  const expectedLink = publicOrigin + '/candidate/tests/spirit-animal/';
  const shortScreen = viewports.at(-1);
  const publicSite = previewAt(configuredSite, publicOrigin);
  const unconfiguredHttps = previewAt(defaultSite, publicOrigin);
  const relay = { ...staticArtifact, relayOrigin: configuredSite.origin };
  record('HTTPS alone does not enable copy for an unconfigured standalone artifact', await observePage(browser,
    unconfiguredHttps, shortScreen, page => verifyCopySuppression(page, unconfiguredHttps),
    { ...staticArtifact, relayOrigin: defaultSite.origin }));
  for (const site of [configuredSite, previewAt(configuredSite, 'https://preview.mindquiz.example')]) {
    const network = site.origin === configuredSite.origin ? staticArtifact : relay;
    record('configured standalone sharing requires the exact origin', await observePage(browser, site, shortScreen,
      page => verifyCopySuppression(page, site), network));
  }
  record('configured standalone canonical clipboard, fresh recipient and asynchronous re-entry', await observePage(
    browser, publicSite, shortScreen, (page, context) => verifyShareReentry(page, context, publicSite, expectedLink), relay));
  record('configured standalone browser clipboard denial, named manual link and explicit tied PNG', await observePage(
    browser, publicSite, shortScreen, page => verifyManualCopy(page, publicSite, expectedLink), { ...relay, denyClipboard: true }));
}

export async function runStandaloneCandidateJourneys(browser, site) {
  assert.equal(testIds.length, 5, 'the standalone release suite covers all five candidates');
  const staticArtifact = { staticArtifact: true };
  const invitationHashes = new Set();
  for (const id of testIds) {
    const hashes = new Set();
    for (const viewport of viewports.slice(0, 2)) {
      const actual = await observePage(browser, site, viewport,
        page => exercisePath(page, site, viewport, id, fixtures[id], staticArtifact), staticArtifact);
      hashes.add(actual.png.invitationHash);
      record('standalone desktop/mobile full path', actual);
    }
    assert.equal(hashes.size, 1, 'the default invitation bitmap is identical across each test’s different results');
    invitationHashes.add([...hashes][0]);
  }
  assert.equal(invitationHashes.size, testIds.length, 'default images stay distinct between test introductions');
  record('standalone invitation privacy', { distinctPublicImages: invitationHashes.size });
  for (const [id, name] of [['ei-person', 'near-two'], ['meeting-role', 'three-near-directions']]) {
    record('standalone close scores keep distinct result evidence', await observePage(browser, site, viewports[1],
      page => verifyAdditionalOutcome(page, site, id, name, fixtures[id].otherOutcomes[name]), staticArtifact));
  }
  const id = 'spirit-animal';
  record('standalone draft, expiry and loaded offline flow', await observePage(browser, site, viewports[0],
    (page, context) => verifyInterruptedSessions(page, context, site, id, fixtures[id]),
    { ...staticArtifact, intentionalOffline: true }));
  record('standalone storage refusal', await observePage(browser, site, viewports[0],
    page => checkUnavailableStorage(page, site, id, fixtures[id]), staticArtifact));
  record('standalone cover resource failure', await verifyCoverFailure(browser, site, staticArtifact));
  record('standalone share reentry and actual device-local PNG', await observePage(browser, site, viewports[0],
    (page, context) => verifyShareReentry(page, context, site), staticArtifact));
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  await runGuardedCandidateJourneys();
}

async function runGuardedCandidateJourneys() {
  const site = await startProductCandidate();
  let browser;
  try {
    await verifyBoundary(site);
    browser = await chromium.launch({
      headless: true,
      ...(process.env.MQ_CHROMIUM_EXECUTABLE ? { executablePath: process.env.MQ_CHROMIUM_EXECUTABLE } : {}),
    });
    const queryGuard = await observePage(browser, site, viewports[0], async page => {
      const path = site.url + '?candidate=1';
      await page.route(path, async route => {
        const response = await route.fetch();
        const html = (await response.text()).replace('<meta name="mindquiz-product-candidate" content="isolated-guest-v1">', '');
        await route.fulfill({ response, body: html });
      });
      await page.goto(path);
      await page.locator('.test-card[data-test-id]').first().waitFor();
      assert.equal(await page.locator('body.mq-product').count(), 0, 'URL flags cannot enable isolated mode');
      return { unmarkedQueryRejected: true };
    });
    record('candidate marker guard', queryGuard);
    record('short-screen brand and favicon', await observePage(browser, site, viewports.at(-1),
      page => verifyShortScreenBrand(page, site)));
    record('guarded exit at double text size', await observePage(browser, site, { width: 320, height: 568, touch: true },
      page => verifyGuardedExit(page, site)));
    record('direct mobile intro waits for layout CSS', await observePage(browser, site, viewports[1],
      page => verifyCandidateStylesBeforeIntro(page, site, testIds.includes('ei-person') ? 'ei-person' : testIds[0])));
    const invitationHashes = new Set();
    for (const id of testIds) {
      const hashesForTest = new Set();
      for (const viewport of viewports) {
        let actual;
        try {
          actual = await observePage(browser, site, viewport, page => exercisePath(page, site, viewport, id, fixtures[id]));
        } catch (error) {
          console.error(JSON.stringify({ check: 'core candidate path', result: 'fail', id, viewport: viewport.name, message: error.message }));
          throw error;
        }
        hashesForTest.add(actual.png.invitationHash);
        record('core candidate path', actual);
      }
      assert.equal(hashesForTest.size, 1, 'invitation pixels are independent of answers, results and viewport');
      invitationHashes.add([...hashesForTest][0]);
      record('refresh, exit, resume, offline', await observePage(browser, site, viewports[0],
        (page, context) => verifyInterruptedSessions(page, context, site, id, fixtures[id]), { intentionalOffline: true }));
      record('storage failure', await observePage(browser, site, viewports[0],
        page => checkUnavailableStorage(page, site, id, fixtures[id])));
      for (const [name, expected] of Object.entries(fixtures[id].otherOutcomes ?? {})) {
        record('independent additional outcome', await observePage(browser, site, viewports[1],
          page => verifyAdditionalOutcome(page, site, id, name, expected)));
      }
    }
    assert.equal(invitationHashes.size, testIds.length, 'each test uses visually distinct invitation output');
    record('default invitation privacy', { tests: testIds.length, goal: 'same pixels across distinct results, different pixels across themes' });
    const existingRoles = new Set(['lion', 'owl', 'bear']);
    for (const key of Object.keys(roleFixtures).filter(key => !existingRoles.has(key))) {
      record('illustrated role report and PNG', await observePage(browser, site, viewports[0],
        page => verifyIllustratedRole(page, site, key)));
    }
    record('card privacy and export typography stress', await observePage(browser, site, viewports[3],
      page => verifyCardLayouts(page, site)));
    record('missing role portrait scope and PNG', await verifyRoleArtworkFailure(browser, site));
    record('cover asset HTTP failure', await verifyCoverFailure(browser, site));
    record('preview share re-entry ignores old PNG and offers no link', await observePage(browser, site, viewports[0],
      (page, context) => verifyShareReentry(page, context, site)));
  } finally {
    await browser?.close();
    await site.close();
  }
}
