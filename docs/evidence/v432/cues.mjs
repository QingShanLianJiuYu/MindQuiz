import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {existsSync} from 'node:fs';
import {readFile, mkdir, appendFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const [root, out, stage, engine='chromium'] = process.argv.slice(2);
assert.ok(['before','after'].includes(stage));
const internal=existsSync(resolve(root,'internal-manifest.json'));
const manifest=createHash('sha256').update(await readFile(resolve(root,internal?'internal-manifest.json':'artifact-manifest.json'))).digest('hex');
const src = file => import(pathToFileURL(resolve('scripts',file)));
await mkdir(out);
const log = async row => appendFile(resolve(out,'events.jsonl'),JSON.stringify(row)+'\n');
const browser = await createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright')[engine].launch({
  executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE'],
});
const site = internal
  ? await (await src('serve-internal-candidate.mjs')).startInternalCandidate(root,{profile:'v32'})
  : await (await src('serve-candidate-artifact.mjs')).startCandidateArtifact({root});
const pairs=[
  ['121323','121221','achievement',6,'一件事情有了进展',12],
  ['112423','112213','serenity',5,'从容做完之后还能停下来休息',9],
  ['134121','134232','relational',6,'和熟悉的人自在相处',9],
];
try {
  const errors=[];
  const viewport = internal ? {width:320,height:640} : {width:375,height:812};
  await log({engine,version:browser.version(),stage,manifest,viewport,internal});
  const page = await browser.newPage({viewport,reducedMotion:'reduce'});
  page.setDefaultTimeout(10000);
  page.on('pageerror',err=>errors.push(err.name));
  const modal=page.locator('#modal-content');
  const act = id => modal.locator('[data-action="'+id+'"]').press('Enter');
  for (const [wish,recall,key,q,choice,score] of pairs) {
    let previous;
    for (const code of [wish,recall]) {
      await page.goto(site.origin+'/candidate/tests/happiness-source');
      if (internal) await page.evaluate(()=>document.documentElement.style.fontSize='200%');
      await act('start-test');
      for (const n of code) {
        await modal.locator('[data-option-index="'+(Number(n)-1)+'"]').press('Enter');
        await act('next-question');
      }
      const row=modal.locator('[data-result-key="'+key+'"]');
      await row.waitFor();
      const block=row.locator('[data-report-block="example"]');
      const list=row.locator('.mq-evidence-list');
      const detail=row.locator('.mq-breakdown');
      const cue=block.locator('[data-recall-source]');
      const headers=await modal.locator('[data-result-key]').evaluateAll(rows=>rows.map(el=>el.dataset.resultKey));
      const heading=await block.locator('h4').innerText();
      const shown=await list.locator('li').evaluateAll(els=>els.map(el=>el.dataset.optionId));
      const note=await row.locator('.mq-score-note').innerText();
      if (score) assert.match(note,new RegExp(score+' 分'));
      assert.equal(heading,code===wish?'想象一个你期待的片段':'回看一个近期片段');
      assert.equal(shown.length,2);
      assert.ok(shown.every(id=>/^H-0[234]-/.test(id)));
      if (previous) assert.deepEqual({shown,note,headers},previous);
      previous={shown,note,headers};
      assert.equal(await row.locator('[data-action="candidate-copy-action"]').count(),Number(code===wish && key==='relational'));
      const expected=stage==='after' && code===recall;
      assert.equal(await cue.count(),Number(expected));
      const source=expected?await cue.innerText():null;
      if (source) {
        assert.ok(source.includes('第 '+q+' 题') && source.includes(choice) && source.includes('主分 +3'));
        assert.ok(await cue.isVisible());
      }
      assert.ok(!await detail.evaluate(el=>el.open));
      const visible=await row.innerText();
      assert.equal(visible.includes(choice),expected);
      const dimensions=await modal.evaluate(el=>[el.clientWidth,el.scrollWidth]);
      assert.ok(dimensions[1]<=dimensions[0]);
      await list.evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
      await page.screenshot({path:resolve(out,code+'.png')});
      if (expected) {
        await block.evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
        const layout=await cue.evaluate(el=>{
          const r=el.getBoundingClientRect();
          const range=new Range();
          range.selectNodeContents(el.firstChild);
          const rects=[...range.getClientRects()];
          return {top:r.top,bottom:r.bottom,lines:rects.length,inWindow:r.top>=0&&r.bottom<=innerHeight};
        });
        assert.ok(layout.inWindow);
        assert.equal(layout.lines,1);
        if (internal) await page.screenshot({path:resolve(out,code+'-cue.png')});
      }
      await detail.locator('summary').press('Enter');
      const breakdown=await detail.locator('li').allInnerTexts();
      if (code===recall) assert.ok(breakdown.some(s=>s.includes(choice)&&s.includes('主分 +3')));
      await detail.locator('summary').press('Enter');
      assert.ok(!await detail.evaluate(el=>el.open));
      await log({code,key,headers,note,shown,heading,source,dimensions,breakdown});
    }
  }
  assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  await log({errors});
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  await site.close();
}
