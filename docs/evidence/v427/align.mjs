import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [artifact, source, ...extra] = process.argv.slice(2);
assert.ok(artifact && !extra.length, 'Usage: node tests/ci/product-history-remove-browser.mjs <artifact> [source]');
const root = resolve(artifact);
const internal = existsSync(resolve(root, 'internal-manifest.json'));
const manifest = await readFile(resolve(root, internal ? 'internal-manifest.json' : 'artifact-manifest.json'));
const scripts = source ? pathToFileURL(resolve(source, 'scripts') + '/') : new URL('../../scripts/', import.meta.url);
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const site = internal
  ? await (await import(new URL('serve-internal-candidate.mjs', scripts))).startInternalCandidate(root, { profile: 'v32' })
  : await (await import(new URL('serve-candidate-artifact.mjs', scripts))).startCandidateArtifact({ root });

const url = site.origin + '/candidate/#history-section';
const historyKey = 'mindquiz.p02-r01.history';
function summary(testId, testName, key, name) {
  return {
    testId, testName, winners: [{ key, name }],
    version: {
      content: testId + '-p02-r01-content-v1', scoring: 'p02-r01-weighted-highest-ties-v1',
      report: testId + '-p02-r02-report-v2',
    },
    completedAt: '2026-12-01T09:00:00.000Z',
  };
}
const direct = summary('communication-style', '你的沟通风格是什么？', 'direct', '先讲重点');
const fox = summary('spirit-animal', '你的灵魂动物是什么？', 'fox', '狐狸');
const initial = JSON.stringify([direct, fox], null, 2);
const keep = {
  'mindquiz.p02-r01.draft.spirit-animal': JSON.stringify({
    contentVersion: fox.version.content, scoringVersion: fox.version.scoring,
    questionId: 'A-02', choices: { 'A-01': 'A-01-B' }, expiresAt: Date.now() + 3600000,
  }),
  'unrelated.setting': 'keep this value',
};

const browser = await engine.launch({executablePath});
try {
  const localStorage=Object.entries({...keep,[historyKey]:initial}).map(([name,value])=>({name,value}));
  const page=await browser.newPage({reducedMotion:'reduce',hasTouch:true,storageState:{cookies:[],origins:[{origin:site.origin,localStorage}]}});
  await page.goto(url);
  await page.locator('[data-action="candidate-remove-one"]').first().waitFor();
  await page.evaluate(()=>document.fonts.ready);
  for (let [width,height] of [[375,812],[320,568],[360,720],[390,844],[412,868],[768,1024],[1280,720]]) {
    await page.setViewportSize({width,height});
    for(let size of [100,150,200]) {
      await page.evaluate(size=>document.documentElement.style.fontSize=size+'%',size);
      for (let selector of ['remove-one','clear-history']) {
        const button=page.locator('[data-action="candidate-'+selector+'"]').first();
        await button.evaluate(el=>el.scrollIntoView({block:'end',behavior:'instant'}));
        let a=await button.boundingBox();
        await button.press('Enter');
        const yes=page.locator('[data-action="candidate-remove-confirm"]');
        let b=await yes.boundingBox();
        const ranges=['x','y'].map((d,i)=>[Math.max(a[d],b[d]),Math.min(...[a,b].map(e=>e[d]+e[['width','height'][i]]))]);
        const overlap=ranges.every(([l,h])=>h-l>=2);
        console.log(JSON.stringify({width,height,size,selector,a,b,ranges,overlap}));
        await page.keyboard.press('Escape');
      }
    }
  }
} finally { await browser.close();await site.close(); }
