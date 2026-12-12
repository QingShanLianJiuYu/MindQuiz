import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const [root, engine, out] = process.argv.slice(2);
assert.ok(['chromium','webkit'].includes(engine));
const {startCandidateArtifact} = await import(pathToFileURL(resolve(root, 'source/scripts/serve-candidate-artifact.mjs')));
const sha = createHash('sha256').update(await readFile(resolve(root,'a/artifact-manifest.json'))).digest('hex');
assert.equal(sha, 'ef3b265e5e3368ea8c898b615fe513993d27067004f538f92d70f4b33cb4da5b');
const browser = await createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright')[engine].launch();
const site = await startCandidateArtifact({root: resolve(root,'a')});
const button = (p,id) => p.locator('#modal-content [data-action="' + id + '"]');
const read = p => p.evaluate(() => localStorage.getItem('mindquiz.p02-r01.draft.spirit-animal'));
const start = new Date('2026-12-08T15:00:00Z');
const url = site.origin + '/candidate/tests/spirit-animal';
try {
  for (const scenario of ['expired', 'changed', 'differentChoice']) {
    const ctx = await browser.newContext({viewport:{width:320,height:568},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    const errors = [];
    try {
      ctx.setDefaultTimeout(7500);
      await ctx.route('**/*', route => {
        if (new URL(route.request().url()).origin === site.origin && route.request().method() === 'GET') return route.continue();
        errors.push('off origin');
        return route.abort();
      });
      const a = await ctx.newPage(), b = await ctx.newPage();
      for (const p of [a,b]) {
        p.on('pageerror',error=>errors.push(error.message));
        await p.clock.setFixedTime(start);
      }
      await b.goto(url);
      await button(b, 'start-test').tap();
      await b.locator('[data-option-index="1"]').tap();
      await button(b,'candidate-draft').check();
      await b.locator('[data-candidate-draft-status]').filter({hasText:'本机已保存进度'}).waitFor();
      const saved = await read(b);
      assert.equal(JSON.parse(saved).expiresAt, start.getTime()+86400000);
      await a.goto(url);
      await button(a, 'resume-test').waitFor();
      assert.match(await a.locator('.mq-resume-count').innerText(),/第 1 题/);
      if (scenario !== 'expired') await a.evaluate(()=> { document.documentElement.style.fontSize='200%'; });
      if (scenario === 'expired') await a.clock.setFixedTime(new Date(start.getTime()+86400000));
      else {
        if (scenario === 'changed') await button(b, 'next-question').tap();
        else await b.locator('[data-option-index="2"]').tap();
        await b.locator('.mq-draft:not([aria-busy="true"])').waitFor();
        assert.notEqual(saved === await read(b),true);
      }
      const updated = await read(b);
      await a.bringToFront();
      await button(a, 'resume-test').tap();
      const notice = a.locator('.mq-intro-main .mq-notice');
      await notice.waitFor();
      const message = await notice.innerText();
      const pos = await notice.boundingBox();
      const visible = pos.y>=-1 && pos.y+pos.height<=569;
      const layout = await a.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,getComputedStyle(document.documentElement).fontSize]);
      assert.equal(layout[0],layout[1]);
      assert.equal(await a.locator('[data-quiz-current]').count(),0);
      assert.ok(visible,JSON.stringify(pos));
      if (out) await a.screenshot({path:resolve(out,engine+'-'+scenario+'.png'),animations:'disabled'});
      if (scenario==='expired') {
        assert.match(message,/已过期/);
        assert.equal(await read(a),null);
        await button(a,'start-test').waitFor();
        assert.equal(await button(a,'resume-test').count(),0);
      } else {
        assert.match(message,/本机进度已改变/);
        assert.ok(updated === await read(a));
        const q = scenario==='changed' ? '2' : '1';
        assert.ok((await a.locator('.mq-resume-count').innerText()).includes('第 '+q+' 题'));
        await button(a,'resume-test').tap();
        assert.equal(await a.locator('[data-quiz-current]').innerText(),q);
        if (scenario==='differentChoice') assert.equal(await a.locator('[data-option-index="2"]').getAttribute('aria-pressed'),'true');
        assert.ok(updated === await read(a));
      }
      assert.deepEqual(errors,[]);
      console.log(JSON.stringify({engine, version:browser.version(),sha,scenario,layout,message,visible,restoredOrCleared:true,errors}));
    } finally { await ctx.close(); }
  }
} finally { await browser.close(); await site.close(); }
